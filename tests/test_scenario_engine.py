import pytest

from api.scenario_engine import Project, compare_projects


def test_aggregate_comparison_and_order_independence():
    projects = [Project("a", 20, 0.25, 0.5), Project("b", 10, 0.4)]
    result = compare_projects(projects)
    assert result == compare_projects(projects[::-1])
    assert result["baseline_expected_units"] == pytest.approx(9)
    assert result["expected_units"] == pytest.approx(14)
    assert result["delta_expected_units"] == pytest.approx(5)
    assert result["projects"][1]["probability_adjusted"] is False
    assert result["expected_units_interval"] is None


def test_zero_and_one_are_valid_including_a_zero_override():
    result = compare_projects([Project("a", 10, 1, 0), Project("b", 20, 0, 1)])
    assert result["expected_units"] == 20
    assert result["baseline_expected_units"] == 10
    assert result["delta_expected_units"] == 10


def test_canonical_id_cannot_be_counted_twice():
    with pytest.raises(ValueError, match="Duplicate"):
        compare_projects([Project("a", 10, 0.2), Project("a", 20, 0.3)])


@pytest.mark.parametrize("units", [None, 0, -1, 1.5, True])
def test_rejects_missing_or_invalid_capacity(units):
    with pytest.raises(ValueError, match="Eligible capacity"):
        compare_projects([Project("a", units, 0.2)])


@pytest.mark.parametrize("value", [None, -0.01, 1.01, float("nan"), float("inf"), True])
def test_invalid_baseline_probability_rejected(value):
    with pytest.raises(ValueError, match="baseline_probability"):
        compare_projects([Project("a", 10, value)])


def test_invalid_adjustment_and_empty_portfolio_rejected():
    with pytest.raises(ValueError, match="adjusted_probability"):
        compare_projects([Project("a", 10, 0.2, -0.2)])
    with pytest.raises(ValueError, match="between"):
        compare_projects([])
