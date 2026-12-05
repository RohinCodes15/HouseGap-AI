"""Tune a bounded Random Forest grid on approved development rows."""
import argparse
import json
from itertools import product
from pathlib import Path

from ml.entitlement_features import DATE_COLUMN, EntitlementFeatures
from ml.model_baseline import development_panels, load_development

FIXED = {"n_estimators": 200, "random_state": 42, "n_jobs": 1}
THRESHOLD = 0.5


def configurations():
    for depth, leaf, weight in product((3, 6), (5, 20), (None, "balanced")):
        yield FIXED | {"max_depth": depth, "min_samples_leaf": leaf, "class_weight": weight}


def rank(trial):
    scores = trial["metrics"]
    return -scores["pr_auc"], scores["brier_score"], trial["index"]


def validation_metrics(labels, probabilities):
    from sklearn import metrics

    predicted = probabilities >= THRESHOLD
    return {
        "accuracy": metrics.accuracy_score(labels, predicted),
        "balanced_accuracy": metrics.balanced_accuracy_score(labels, predicted),
        "precision": metrics.precision_score(labels, predicted, zero_division=0),
        "recall": metrics.recall_score(labels, predicted, zero_division=0),
        "f1": metrics.f1_score(labels, predicted, zero_division=0),
        "roc_auc": metrics.roc_auc_score(labels, probabilities),
        "pr_auc": metrics.average_precision_score(labels, probabilities),
        "brier_score": metrics.brier_score_loss(labels, probabilities),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("development", type=Path)
    parser.add_argument("release", type=Path)
    parser.add_argument("output_dir", type=Path)
    args = parser.parse_args()
    if args.output_dir.exists():
        parser.error("Output directory must be new")
    rows, receipt = load_development(args.development, args.release)
    train, validation = development_panels(rows)

    import platform
    import joblib
    import sklearn
    from sklearn.ensemble import RandomForestClassifier

    y_train = train.label_status.eq("linked").astype(int)
    y_val = validation.label_status.eq("linked").astype(int)
    transformer = EntitlementFeatures.fit_training(train[[DATE_COLUMN]], training_ids=train.index)
    x_train = transformer.transform(train[[DATE_COLUMN]])
    x_val = transformer.transform(validation[[DATE_COLUMN]])

    trials = []
    best = None
    selected_model = None
    for index, config in enumerate(configurations()):
        model = RandomForestClassifier(**config).fit(x_train, y_train)
        trial = {"index": index, "configuration": config,
                 "metrics": validation_metrics(y_val, model.predict_proba(x_val)[:, 1])}
        trials.append(trial)
        if best is None or rank(trial) < rank(best):
            best, selected_model = trial, model

    args.output_dir.mkdir(parents=True, exist_ok=False)
    joblib.dump({"model": selected_model, "features": transformer, "feature_columns": list(x_train)},
                args.output_dir / "random_forest.joblib")
    reports = {
        "configuration.json": {
            "selected": best["configuration"], "threshold": THRESHOLD, "positive_class": "linked",
            "selection_rule": ["highest validation average precision", "lowest Brier score", "grid order"],
            "pr_auc_method": "average_precision", "release": receipt,
            "sklearn_version": sklearn.__version__, "python_version": platform.python_version(),
        },
        "validation_results.json": {
            "training_n": len(train), "training_linked": int(y_train.sum()),
            "validation_n": len(validation), "validation_linked": int(y_val.sum()),
            "selected_trial": best["index"], "trials": trials,
        },
    }
    for name, content in reports.items():
        (args.output_dir / name).write_text(json.dumps(content, indent=2, sort_keys=True, allow_nan=False) + "\n")


if __name__ == "__main__":
    main()
