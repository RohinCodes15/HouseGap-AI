import pandas as pd
import pytest

from common import LOWER_INCOME_DR
from preprocess_cohort import REQUIRED, prepare


def row(year="2020", apn="001-2", date="2020-01-01", units="2", **overrides):
    result = dict.fromkeys(REQUIRED)
    result.update(JURIS_NAME=" example ", CNTY_NAME="County", YEAR=year,
                  APN=apn, ENT_APPROVE_DT1=date, UNIT_CAT="5+")
    result[LOWER_INCOME_DR[0]] = units
    return result | overrides


def test_schema_and_nullable_fields():
    with pytest.raises(ValueError, match="APN"):
        prepare(pd.DataFrame([row()]).drop(columns="APN"))
    raw = pd.DataFrame([row(), row(apn="9", units="bad"), row(apn="10", units=None)])
    original = raw.copy(deep=True)
    candidate, ledger, summary = prepare(raw)
    pd.testing.assert_frame_equal(raw, original)
    assert candidate.JURIS_NAME.tolist() == ["EXAMPLE"]
    assert candidate.APN.tolist() == ["001-2"]
    assert pd.isna(candidate.iloc[0][LOWER_INCOME_DR[1]])
    assert summary["input_invalid"][LOWER_INCOME_DR[0]] == 1
    assert ledger.exclusion.iloc[1:].tolist() == [
        "invalid_deed_restricted_counts", "no_positive_reported_deed_restricted_units"
    ]


def test_in_year_preference_provenance_and_conflicts():
    raw = pd.DataFrame([row(year="2019"), row(), row(), row(apn="27"), row(apn="27", units="3")])
    candidate, ledger, summary = prepare(raw)
    assert candidate.source_row.tolist() == [1]
    assert ledger.exclusion.fillna("retained").tolist() == [
        "outside_entitlement_year", "retained", "duplicate_entitlement_year_row",
        "conflicting_entitlement_year_rows", "conflicting_entitlement_year_rows"
    ]
    assert summary["conflicting_event_keys"] == 1


def test_open_window_is_never_encoded_as_negative():
    candidate, _, summary = prepare(pd.DataFrame([row(year="2023", date="2023-12-31")]))
    assert candidate.deadline.iloc[0] == pd.Timestamp("2025-12-30")
    assert not candidate.window_closed.iloc[0]
    assert candidate.label_status.tolist() == ["pending_linkage_remediation"]
    assert summary["candidates_with_window_open"] == 1


def test_missing_identity_does_not_collapse_unrelated_rows():
    candidate, ledger, _ = prepare(pd.DataFrame([row(apn=None), row(apn=" n/a ")]))
    assert candidate.empty
    assert ledger.exclusion.tolist() == ["missing_identity", "missing_identity"]
