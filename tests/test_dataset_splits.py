import pandas as pd
import pytest

from ml.dataset_splits import COLUMNS, build_splits


def event(event_id, year, group=None, county="Alameda", status="no_link", **updates):
    return dict(event_id=event_id, project_group_id=group or event_id, county=county,
                entitlement_date=f"{year}-01-01", observation_end="2025-12-31",
                permit_date=None, cohort_status="eligible", label_status=status) | updates


def synthetic_cohort():
    return pd.DataFrame([
        event("train", 2019),
        event("validation", 2022),
        event("temporal", 2023),
        event("geographic", 2023, county=" santa clara county "),
        event("early", 2018, "revision"),
        event("later", 2022, "revision"),
        event("cross_county", 2023, "shared"),
        event("santa_clara_shared", 2018, "shared", county="Santa Clara"),
        event("train_before_test", 2021, "pending"),
        event("unresolved_test", 2023, "pending", status="unresolved"),
        event("open_negative", 2023, entitlement_date="2023-06-01", observation_end="2024-12-31"),
        event("early_positive", 2023, status="linked", permit_date="2023-01-01",
              observation_end="2023-12-31"),
    ], columns=COLUMNS)


def test_group_priority_split_coverage_and_label_free_membership():
    cohort = synthetic_cohort()
    manifest, audit = build_splits(cohort)
    partition = manifest.set_index("event_id").partition
    assert partition[["train", "validation", "temporal", "geographic"]].tolist() == [
        "train", "validation", "temporal_test", "geographic_test"]
    assert partition[["early", "cross_county", "train_before_test"]].isna().all()
    assert partition["later"] == "validation"
    assert partition["santa_clara_shared"] == "geographic_test"
    assert audit["group_overlap"] == audit["geography_violations"] == 0
    assert "label_status" not in manifest
    repeated = build_splits(cohort.sample(frac=1, random_state=12))
    pd.testing.assert_frame_equal(manifest, repeated[0])
    assert audit == repeated[1]


def test_open_negative_excluded_early_positive_kept():
    manifest, audit = build_splits(synthetic_cohort())
    records = manifest.set_index("event_id")
    assert records.loc["open_negative", "disposition"] == "right_censored"
    assert records.loc["early_positive", "partition"] == "temporal_test"
    assert audit["partitions"]["temporal_test"]["linked"] == 1


@pytest.mark.parametrize("days,accepted", [(0, True), (730, True), (731, False), (-1, False)])
def test_permit_horizon_is_inclusive(days, accepted):
    permit = (pd.Timestamp("2022-01-01") + pd.Timedelta(days=days)).date().isoformat()
    cohort = pd.DataFrame([event("case", 2022, status="linked", permit_date=permit)])
    if accepted:
        assert build_splits(cohort)[0].partition.iloc[0] == "validation"
    else:
        with pytest.raises(ValueError, match="dated permit evidence"):
            build_splits(cohort)


def test_duplicate_event_id_and_missing_group_rejected():
    cohort = synthetic_cohort()
    with pytest.raises(ValueError, match="unique"):
        build_splits(pd.concat([cohort, cohort.iloc[:1]]))
    with pytest.raises(ValueError, match="project_group_id"):
        build_splits(cohort.assign(project_group_id=None))
