import json

import pandas as pd
import pytest

from ml.permit_explanations import explain_development


def fixture():
    rows = pd.DataFrame({"ENT_APPROVE_DT1": ["2019-01-02", None, "2022-03-03"]}, index=["a", "b", "c"])
    membership = pd.DataFrame({"partition": ["train", "train", "validation"],
                               "county": ["Alameda"] * 3}, index=rows.index)
    features = ["entitlement_year", "approval_date_missing", "approval_month_01",
                "approval_month_missing", "approval_month_unseen"]
    return rows, membership, features


def scorer(rows):
    return pd.Series({"a": 0.2, "b": 0.4, "c": 0.7}).loc[rows.index]


def run(rows, membership, features, score=scorer):
    return explain_development(rows, membership, score, features, release_id="synthetic", model_id="synthetic")


def test_additivity_missing_and_input_order():
    rows, membership, features = fixture()
    output = run(rows, membership, features)
    assert json.dumps(output) == json.dumps(run(rows.iloc[::-1], membership, features))
    baseline = output["reference"]["mean_calibrated_probability"]
    assert baseline == pytest.approx(0.3)
    for p in output["projects"]:
        assert baseline + p["contribution_probability_points"] == pytest.approx(p["calibrated_probability"])
    assert output["projects"][1]["source_value"] is None
    assert output["global"]["missing_n"] == 1
    assert output["global"]["mean_absolute_contribution"] == pytest.approx(0.2)


def test_rejects_misaligned_predictions():
    rows, membership, features = fixture()
    with pytest.raises(ValueError, match="align"):
        run(rows, membership, features, lambda frame: scorer(frame).iloc[::-1])


def test_rejects_holdout_and_unverified_features():
    rows, membership, features = fixture()
    for column, value in [("partition", "temporal_test"), ("county", "Santa Clara County")]:
        bad = membership.copy()
        bad.loc["c", column] = value
        with pytest.raises(ValueError):
            run(rows, bad, features)
    with pytest.raises(ValueError, match="feature schema"):
        run(rows, membership, features + ["BP_ISSUE_DT1"])
