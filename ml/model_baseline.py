"""Fit registered baselines using hash-bound development-only splits."""
import argparse
from dataclasses import asdict
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path

import pandas as pd

from ml.entitlement_features import DATE_COLUMN, EntitlementFeatures

COLUMNS = {DATE_COLUMN, "event_id", "project_group_id", "county", "partition", "label_status"}
CONFIG = {"C": 1.0, "solver": "lbfgs", "max_iter": 1000, "random_state": 0}


def load_development(path: Path, receipt_path: Path) -> tuple[pd.DataFrame, dict]:
    receipt = json.loads(receipt_path.read_text())
    if receipt.get("decision") != "GO":
        raise ValueError("Approved development release required before reading rows")
    payload = path.read_bytes()
    if sha256(payload).hexdigest() != receipt.get("development_sha256"):
        raise ValueError("Development parquet hash does not match the approved receipt")
    return pd.read_parquet(BytesIO(payload)), receipt


def development_panels(rows: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    if set(rows.columns) != COLUMNS or not rows.columns.is_unique:
        raise ValueError("Expected the development-only input schema")
    if not rows.partition.isin(["train", "validation"]).all():
        raise ValueError("Only training and validation partitions are permitted")
    for col in ("event_id", "project_group_id", "county"):
        if not rows[col].map(lambda v: isinstance(v, str) and bool(v) and v == v.strip()).all():
            raise ValueError(f"Missing or invalid {col}")
    if not rows.event_id.is_unique:
        raise ValueError("Duplicate event IDs")
    if rows.groupby("project_group_id").partition.nunique().gt(1).any():
        raise ValueError("Project groups overlap training and validation")
    county = rows.county.str.upper().str.replace(r"\s+", " ", regex=True)
    if county.isin(["SANTA CLARA", "SANTA CLARA COUNTY"]).any():
        raise ValueError("Santa Clara is reserved for the final geographic holdout")
    dates = pd.to_datetime(rows[DATE_COLUMN], format="%Y-%m-%d", errors="coerce")
    train = rows.partition.eq("train")
    if not (train & dates.dt.year.between(2018, 2021) | ~train & dates.dt.year.eq(2022)).all():
        raise ValueError("Development entitlement dates disagree with split years")
    if not rows.label_status.isin(["linked", "no_link"]).all():
        raise ValueError("Unresolved labels are inadmissible")
    panels = tuple(rows.loc[mask].set_index("event_id").sort_index() for mask in (train, ~train))
    if any(panel.label_status.nunique() != 2 for panel in panels):
        raise ValueError("Both classes are required in each development partition")
    return panels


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

    import numpy as np
    import sklearn
    from sklearn.linear_model import LogisticRegression
    from sklearn import metrics

    y_train = train.label_status.eq("linked").astype(int)
    y_val = validation.label_status.eq("linked").astype(int)
    state = EntitlementFeatures.fit_training(train[[DATE_COLUMN]], training_ids=train.index)
    x_train = state.transform(train[[DATE_COLUMN]])
    x_val = state.transform(validation[[DATE_COLUMN]])
    model = LogisticRegression(**CONFIG).fit(x_train, y_train)
    prevalence = float(y_train.mean())
    baseline = np.full(len(validation), prevalence)
    scores = {"majority": baseline, "logistic_regression": model.predict_proba(x_val)[:, 1]}
    results = {}
    for name, probability in scores.items():
        predicted = (probability >= 0.5).astype(int)
        results[name] = {
            "accuracy": metrics.accuracy_score(y_val, predicted),
            "balanced_accuracy": metrics.balanced_accuracy_score(y_val, predicted),
            "precision": metrics.precision_score(y_val, predicted, zero_division=0),
            "recall": metrics.recall_score(y_val, predicted, zero_division=0),
            "f1": metrics.f1_score(y_val, predicted, zero_division=0),
            "roc_auc": metrics.roc_auc_score(y_val, probability),
            "pr_auc": metrics.average_precision_score(y_val, probability),
            "brier_score": metrics.brier_score_loss(y_val, probability),
        }
    artifacts = {
        "configuration.json": {"logistic_regression": CONFIG, "threshold": 0.5, "tie_class": "linked",
                               "positive_class": "linked", "pr_auc_method": "average_precision",
                               "sklearn_version": sklearn.__version__,
                               "release": receipt},
        "models.json": {"majority": {"linked_probability": prevalence, "class": int(prevalence >= 0.5)},
                        "logistic_regression": {"features": x_train.columns.tolist(),
                                                "transformer": asdict(state),
                                                "coefficients": model.coef_[0].tolist(),
                                                "intercept": float(model.intercept_[0])}},
        "validation_results.json": {"training_n": len(train), "validation_n": len(validation),
                                    "training_linked": int(y_train.sum()),
                                    "validation_linked": int(y_val.sum()), "metrics": results},
    }
    args.output_dir.mkdir(parents=True, exist_ok=False)
    for name, payload in artifacts.items():
        (args.output_dir / name).write_text(json.dumps(payload, indent=2, sort_keys=True, allow_nan=False) + "\n")


if __name__ == "__main__":
    main()
