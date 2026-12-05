"""Calibration components for approved, provenance-verified development predictions."""
import numpy as np


def probabilities(values):
    scores = np.asarray(values, dtype=float)
    if scores.ndim != 1 or not scores.size or not np.isfinite(scores).all() or (
        (scores < 0) | (scores > 1)
    ).any():
        raise ValueError("Expected a nonempty vector of probabilities in [0, 1]")
    return scores


def validate_partitions(fit, selection):
    """Validate separation after upstream OOF provenance and approval checks."""
    for rows, role in [(fit, "train_oof"), (selection, "validation")]:
        if rows.empty or not rows.partition.eq(role).fillna(False).all():
            raise ValueError("Calibration requires train OOF and development validation only")
        for field in ("event_id", "project_group_id", "county"):
            if not rows[field].map(lambda v: isinstance(v, str) and bool(v) and v == v.strip()).all():
                raise ValueError(f"Invalid {field}")
        if not rows.event_id.is_unique:
            raise ValueError("Duplicate prediction event IDs")
        if rows.county.str.upper().str.replace(r"\s+", " ", regex=True).isin(
            ["SANTA CLARA", "SANTA CLARA COUNTY"]
        ).any():
            raise ValueError("Santa Clara is reserved")
        years = range(2018, 2022) if role == "train_oof" else [2022]
        if not rows.entitlement_year.isin(years).all():
            raise ValueError("Entitlement years disagree with development partition")
        if set(rows.label) != {0, 1}:
            raise ValueError("Both binary classes must be present")
        probabilities(rows.probability)
    for field in ("event_id", "project_group_id"):
        if fit[field].isin(selection[field]).any():
            raise ValueError(f"Calibration partitions overlap on {field}")


def apply_calibration(values, state):
    scores = probabilities(values)
    if state["method"] == "uncalibrated":
        return scores
    if state["method"] == "sigmoid":
        from scipy.special import expit, logit

        return expit(state["intercept"] + state["coefficient"] * logit(np.clip(scores, 1e-6, 1 - 1e-6)))
    if state["method"] == "isotonic":
        return np.interp(scores, state["x"], state["y"])
    raise ValueError("Unknown calibration method")


def probability_metrics(labels, scores):
    y, p = np.asarray(labels), probabilities(scores)
    if y.shape != p.shape or not np.isin(y, [0, 1]).all():
        raise ValueError("Expected aligned binary labels")
    clipped = np.clip(p, 1e-15, 1 - 1e-15)
    bins = np.minimum((p * 10).astype(int), 9)
    curve = [
        {"bin": i, "n": int(mask.sum()), "mean_probability": float(p[mask].mean()),
         "observed_rate": float(y[mask].mean())}
        for i in range(10) if (mask := bins == i).any()
    ]
    return {"brier_score": float(np.mean((p - y) ** 2)),
            "log_loss": float(-np.mean(y * np.log(clipped) + (1 - y) * np.log1p(-clipped))),
            "reliability": curve}


def select_calibration(fit, selection):
    """Run only on an approved OOF export and disjoint development selection panel."""
    validate_partitions(fit, selection)
    from scipy.special import logit
    from sklearn.isotonic import IsotonicRegression
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import balanced_accuracy_score

    states = [{"method": "uncalibrated"}]
    p = probabilities(fit.probability)
    counts = fit.label.value_counts()
    if counts.min() >= 20 and np.unique(p).size >= 2:
        sigmoid = LogisticRegression(solver="lbfgs", C=1).fit(
            logit(np.clip(p, 1e-6, 1 - 1e-6)).reshape(-1, 1), fit.label
        )
        states.append({"method": "sigmoid", "coefficient": float(sigmoid.coef_[0, 0]),
                       "intercept": float(sigmoid.intercept_[0])})
    if len(fit) >= 1000 and counts.min() >= 100 and np.unique(p).size >= 10:
        iso = IsotonicRegression(out_of_bounds="clip").fit(p, fit.label)
        states.append({"method": "isotonic", "x": iso.X_thresholds_.tolist(),
                       "y": iso.y_thresholds_.tolist()})
    trials = [{"state": state, **probability_metrics(selection.label, apply_calibration(selection.probability, state))}
              for state in states]
    selected = min(trials, key=lambda t: (t["brier_score"], t["log_loss"]))
    calibrated = apply_calibration(selection.probability, selected["state"])
    thresholds = [0.5, 0.4, 0.6, 0.3, 0.7]
    threshold_trials = [{"threshold": t, "balanced_accuracy": float(
        balanced_accuracy_score(selection.label, calibrated >= t)
    )} for t in thresholds]
    threshold = max(threshold_trials, key=lambda t: t["balanced_accuracy"])["threshold"]
    return {"state": selected["state"], "threshold": threshold, "trials": trials,
            "threshold_trials": threshold_trials}
