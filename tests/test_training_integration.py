import pandas as pd
import pytest

from ml.dataset_splits import COLUMNS, build_splits
from ml.entitlement_features import DATE_COLUMN, EntitlementFeatures
from preprocess_cohort import REQUIRED, LOWER_INCOME_DR, prepare


def test_training_interfaces_end_to_end():
    # Synthetic reviewed event and permit evidence is keyed to raw source rows.
    cases = [
        ("train", "2019-01-01", "Alameda", "unique", "no_link", None),
        ("earlier_revision", "2020-01-01", "Alameda", "revision", "no_link", None),
        ("validation", "2022-03-01", "Alameda", "revision", "no_link", None),
        ("temporal", "2023-04-01", "Alameda", "time", "linked", "2023-05-01"),
        ("cross_county", "2023-05-01", "Alameda", "county", "no_link", None),
        ("geographic", "2023-06-01", "Santa Clara", "county", "no_link", None),
        ("open_negative", "2023-07-01", "Fresno", "open", "no_link", None),
    ]
    records = [dict.fromkeys(REQUIRED) | {
        "JURIS_NAME": county.upper(), "CNTY_NAME": county, "YEAR": date[:4],
        "APN": str(index + 1), DATE_COLUMN: date, "BP_ISSUE_DT1": permit,
        LOWER_INCOME_DR[0]: "1",
    } for index, (_, date, county, _, _, permit) in enumerate(cases)]
    records += [records[0].copy(), dict.fromkeys(REQUIRED) | {"JURIS_NAME": "ALAMEDA", "YEAR": "2025"},
                dict.fromkeys(REQUIRED) | {"JURIS_NAME": "SANTA CLARA", "YEAR": "2025"}]
    candidates, ledger, stats = prepare(pd.DataFrame(records))
    assert stats["retained_candidates"] == 7
    assert ledger.loc[7, "exclusion"] == "duplicate_entitlement_year_row"
    assert candidates.label_status.eq("pending_linkage_remediation").all()
    with pytest.raises(ValueError, match="split-input schema"):
        build_splits(candidates)
    source = candidates.set_index("source_row")
    identity = pd.DataFrame([
        {"source_row": i, "event_id": event, "project_group_id": group,
         "label_status": label, "permit_date": permit, "cohort_status": "eligible"}
        for i, (event, _, _, group, label, permit) in enumerate(cases)
    ]).set_index("source_row")
    reviewed = source.drop(columns="label_status").join(identity, validate="one_to_one").rename(
        columns={"CNTY_NAME": "county", DATE_COLUMN: "entitlement_date"}
    )
    manifest, audit = build_splits(reviewed[COLUMNS])
    repeated, _ = build_splits(reviewed[COLUMNS].iloc[::-1])
    pd.testing.assert_frame_equal(manifest, repeated)
    assert audit["group_overlap"] == audit["geography_violations"] == 0
    assert audit["dispositions"] == {"included": 4, "group_reserved_in_higher_partition": 2, "right_censored": 1}
    assert {key: (value["linked"], value["no_link"]) for key, value in audit["partitions"].items()} == {
        "train": (0, 1), "validation": (0, 1), "temporal_test": (1, 0), "geographic_test": (0, 1)
    }
    dates = source[[DATE_COLUMN]].join(identity[["event_id"]], validate="one_to_one").set_index("event_id")
    membership = manifest.set_index("event_id").partition
    training_ids = membership.index[membership.eq("train")]
    assert training_ids.tolist() == ["train"]
    assert membership["temporal"] == "temporal_test"
    assert membership["geographic"] == "geographic_test"
    state = EntitlementFeatures.fit_training(dates.loc[training_ids], training_ids=training_ids)
    assert state.months == (1,) and state.median_year == 2019.0
    for partition in ("train", "validation", "temporal_test", "geographic_test"):
        ids = membership.index[membership.eq(partition)]
        transformed = state.transform(dates.loc[ids])
        assert transformed.index.equals(ids) and not transformed.isna().any().any()
        assert transformed.approval_month_unseen.iloc[0] == int(partition != "train")
    with pytest.raises(ValueError, match="locked training IDs"):
        EntitlementFeatures.fit_training(dates, training_ids=training_ids)
    assert reviewed.loc[3, "permit_date"] == "2023-05-01"
    assert "permit_date" not in manifest
