import pandas as pd
import pytest

from ml.permit_calibration import apply_calibration, probability_metrics, validate_partitions


def test_probability_metrics_and_endpoint_bins():
    result = probability_metrics([0, 1], [0.25, 1.0])
    assert result["brier_score"] == pytest.approx(0.03125)
    assert result["log_loss"] == pytest.approx(0.1438410362)
    assert [b["bin"] for b in result["reliability"]] == [2, 9]


def test_isotonic_interpolation_and_clipping():
    p = apply_calibration([0, 0.5, 1], {"method": "isotonic", "x": [0.2, 0.8], "y": [0.1, 0.9]})
    assert p.tolist() == pytest.approx([0.1, 0.5, 0.9])


@pytest.mark.parametrize("value", [-0.1, 1.1, float("nan")])
def test_rejects_invalid_probability(value):
    with pytest.raises(ValueError, match="probabilities"):
        probability_metrics([0], [value])


def test_rejects_overlap_and_holdout_roles():
    fit = pd.DataFrame({"event_id": ["a", "b"], "project_group_id": ["x", "y"],
                        "county": "Alameda", "entitlement_year": 2021, "partition": "train_oof", "label": [0, 1],
                        "probability": [0.2, 0.9]})
    selection = fit.assign(event_id=["c", "d"], project_group_id=["z", "w"], partition="validation", entitlement_year=2022)
    validate_partitions(fit, selection)
    with pytest.raises(ValueError, match="overlap"):
        validate_partitions(fit, selection.assign(project_group_id=["x", "w"]))
    with pytest.raises(ValueError, match="development validation"):
        validate_partitions(fit, selection.assign(partition="temporal_test"))
    with pytest.raises(ValueError, match="Entitlement years"):
        validate_partitions(fit, selection.assign(entitlement_year=2023))
    with pytest.raises(ValueError, match="Santa Clara"):
        validate_partitions(fit, selection.assign(county="Santa Clara County"))
