"""Fit a bounded LightGBM grid using approved development rows only."""
import argparse
from dataclasses import asdict
from itertools import product
import json
from pathlib import Path
import platform

from ml.entitlement_features import DATE_COLUMN, EntitlementFeatures
from ml.model_baseline import development_panels, load_development
from ml.model_random_forest import THRESHOLD, rank, validation_metrics

MAX_ROUNDS = 400
PATIENCE = 25
FIXED = {
    "objective": "binary", "metric": "binary_logloss", "n_estimators": MAX_ROUNDS,
    "max_depth": 4, "min_child_samples": 20, "reg_alpha": 0.1,
    "random_state": 42, "n_jobs": 1, "deterministic": True,
    "force_col_wise": True, "verbosity": -1,
}


def configurations():
    for leaves, rate, l2 in product((7, 15), (0.03, 0.07), (1.0, 5.0)):
        yield FIXED | {"num_leaves": leaves, "learning_rate": rate, "reg_lambda": l2}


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

    import lightgbm as lgb
    import sklearn

    transformer = EntitlementFeatures.fit_training(train[[DATE_COLUMN]], training_ids=train.index)
    x_train = transformer.transform(train[[DATE_COLUMN]])
    x_val = transformer.transform(validation[[DATE_COLUMN]])
    y_train = train.label_status.eq("linked").astype(int)
    y_val = validation.label_status.eq("linked").astype(int)

    trials = []
    best = None
    selected = None
    for index, config in enumerate(configurations()):
        model = lgb.LGBMClassifier(**config)
        model.fit(
            x_train, y_train, eval_set=[(x_val, y_val)],
            callbacks=[lgb.early_stopping(PATIENCE, first_metric_only=True, verbose=False)],
        )
        iteration = int(model.best_iteration_)
        probabilities = model.predict_proba(x_val, num_iteration=iteration)[:, 1]
        trial = {
            "index": index, "configuration": config, "best_iteration": iteration,
            "metrics": validation_metrics(y_val, probabilities),
        }
        trials.append(trial)
        if best is None or rank(trial) < rank(best):
            best, selected = trial, model

    args.output_dir.mkdir(parents=True, exist_ok=False)
    selected.booster_.save_model(str(args.output_dir / "lightgbm.txt"), num_iteration=best["best_iteration"])
    outputs = {
        "feature_state.json": {"state": asdict(transformer), "feature_columns": list(x_train)},
        "configuration.json": {
            "selected": best["configuration"], "best_iteration": best["best_iteration"],
            "early_stopping": {"metric": "binary_logloss", "patience": PATIENCE},
            "threshold": THRESHOLD, "positive_class": "linked", "pr_auc_method": "average_precision",
            "selection_rule": ["highest validation average precision", "lowest Brier score", "grid order"],
            "release": receipt, "lightgbm_version": lgb.__version__,
            "sklearn_version": sklearn.__version__, "python_version": platform.python_version(),
        },
        "validation_results.json": {
            "training_n": len(train), "training_linked": int(y_train.sum()),
            "validation_n": len(validation), "validation_linked": int(y_val.sum()),
            "selected_trial": best["index"], "trials": trials,
        },
    }
    for name, data in outputs.items():
        (args.output_dir / name).write_text(json.dumps(data, indent=2, sort_keys=True, allow_nan=False) + "\n")


if __name__ == "__main__":
    main()
