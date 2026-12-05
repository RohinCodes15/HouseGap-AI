"""Exact one-source attribution for the entitlement-date prediction pipeline."""
import math

import pandas as pd

from ml.entitlement_features import DATE_COLUMN, _approval_dates


def explain_development(rows, membership, score_calibrated, feature_names, *, release_id, model_id):
    """Group all date-derived columns as one source and explain calibrated scores.

    Membership and the scorer must come from the same approved frozen release.
    The scorer must return a Series indexed by event ID in input order.
    """
    dates = _approval_dates(rows)
    if rows.empty or not release_id or not model_id:
        raise ValueError("Require development examples and frozen release identifiers")
    if not membership.index.is_unique or not rows.index.isin(membership.index).all():
        raise ValueError("Missing or ambiguous split membership")
    panel = membership.loc[rows.index]
    split = panel["partition"]
    if not split.isin(["train", "validation"]).all():
        raise ValueError("Only development rows may be explained")
    county = panel["county"].astype("string").str.strip().str.upper().str.replace(r"\s+", " ", regex=True)
    if (county.isna() | county.eq("") | county.isin(["SANTA CLARA", "SANTA CLARA COUNTY"])).any():
        raise ValueError("Invalid development county")
    years = dates.dt.year
    train = split.eq("train")
    if ((dates.notna() & train & ~years.between(2018, 2021))
            | (dates.notna() & ~train & ~years.eq(2022))).any():
        raise ValueError("Approval dates disagree with split years")
    if not train.any():
        raise ValueError("A training reference is required")
    features = tuple(feature_names)
    fixed = {"entitlement_year", "approval_date_missing", "approval_month_missing", "approval_month_unseen"}
    months = {f"approval_month_{month:02d}" for month in range(1, 13)}
    if not fixed.issubset(features) or len(set(features)) != len(features) or set(features) - fixed - months:
        raise ValueError("Only the frozen entitlement-date feature schema is supported")

    rows = rows.sort_index()
    scores = score_calibrated(rows)
    if not isinstance(scores, pd.Series) or not scores.index.equals(rows.index):
        raise ValueError("Predictions do not align with event IDs")
    scores = pd.to_numeric(scores, errors="raise")
    if scores.isna().any() or not scores.between(0, 1).all():
        raise ValueError("Expected calibrated probabilities in [0, 1]")
    reference = scores.loc[train.reindex(scores.index)]
    baseline = math.fsum(reference) / len(reference)
    projects = []
    for event_id, probability in scores.items():
        date = dates.loc[event_id]
        contribution = float(probability) - baseline
        projects.append({
            "event_id": str(event_id), "partition": split.loc[event_id],
            "calibrated_probability": float(probability),
            "source_value": None if pd.isna(date) else date.date().isoformat(),
            "source_missing": bool(pd.isna(date)),
            "contribution_probability_points": contribution,
        })
    return {
        "schema_version": 1, "method": "single_source_shapley", "model_id": model_id,
        "release_id": release_id, "target": "APR permit linked within 730 days",
        "association_only": True,
        "source": {"name": DATE_COLUMN, "unit": "calendar_date", "provenance": "APR Table A2 entitlement-year row",
                   "model_features": list(features), "contribution_unit": "probability_point_0_to_1"},
        "reference": {"partition": "train", "n": len(reference), "mean_calibrated_probability": baseline},
        "global": {
            "n": len(projects),
            "mean_absolute_contribution": math.fsum(abs(p["contribution_probability_points"]) for p in projects) / len(projects),
            "missing_n": sum(p["source_missing"] for p in projects),
        },
        "projects": projects,
    }
