import pandas as pd
import pytest

from ml.entitlement_features import DATE_COLUMN, EntitlementFeatures


def rows(values, prefix="train"):
    return pd.DataFrame({DATE_COLUMN: values}, index=[f"{prefix}-{n}" for n in range(len(values))])


@pytest.mark.parametrize("extra", ["BP_ISSUE_DT1", "CO_ISSUE_DT1", "stalled_hi",
                                  "YEAR", "APN", "source_row", "UNIT_CAT"])
def test_only_proven_entitlement_column_is_admitted(extra):
    clean = rows(["2020-01-03"])
    fit = EntitlementFeatures.fit_training(clean, training_ids=clean.index)
    contaminated = clean.assign(**{extra: "excluded"})
    with pytest.raises(ValueError, match="only"):
        EntitlementFeatures.fit_training(contaminated, training_ids=clean.index)
    with pytest.raises(ValueError, match="only"):
        fit.transform(contaminated)


def test_fit_requires_exact_training_membership():
    train = rows(["2020-01-03", "2022-03-01"])
    heldout = rows(["2023-09-12"], "test")
    with pytest.raises(ValueError, match="locked training IDs"):
        EntitlementFeatures.fit_training(pd.concat([train, heldout]), training_ids=train.index)
    with pytest.raises(ValueError, match="locked training IDs"):
        EntitlementFeatures.fit_training(train.iloc[:1], training_ids=train.index)


def test_missing_and_unseen_values_keep_training_schema_and_state():
    train = rows(["2020-01-03", "2022-03-01", None])
    fit = EntitlementFeatures.fit_training(train, training_ids=train.index)
    heldout = rows(["2023-09-12", None, "2023-01-01"], "test")
    features = fit.transform(heldout)
    assert features.columns.equals(fit.transform(train).columns)
    assert features.index.equals(heldout.index)
    assert features.entitlement_year.tolist() == [2023.0, 2021.0, 2023.0]
    assert features.approval_month_missing.tolist() == [0, 1, 0]
    assert features.approval_month_unseen.tolist() == [1, 0, 0]
    assert features.approval_month_01.tolist() == [0, 0, 1]
    assert features.filter(like="approval_month_").sum(axis=1).tolist() == [1, 1, 1]
    assert fit.months == (1, 3)
    assert fit.median_year == 2021.0


def test_malformed_dates_and_all_missing_training_fail():
    missing = rows([None, " "])
    with pytest.raises(ValueError, match="at least one"):
        EntitlementFeatures.fit_training(missing, training_ids=missing.index)
    for value in ["2021-02-29", "2021-1-03", "2021-01-03T06:00:00"]:
        malformed = rows([value])
        with pytest.raises(ValueError, match="ISO"):
            EntitlementFeatures.fit_training(malformed, training_ids=malformed.index)


def test_accepts_preprocessing_datetime_and_preserves_nullable_values():
    train = rows(pd.to_datetime(["2020-01-03", None]))
    fit = EntitlementFeatures.fit_training(train, training_ids=train.index)
    assert fit.transform(train).approval_date_missing.tolist() == [0, 1]
