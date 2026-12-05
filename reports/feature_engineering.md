# Entitlement-time feature engineering

The feature component is ready for synthetic verification. The preprocessing gate still blocks fitting a model or evaluating final holdouts. The target is a building permit linked in the pinned, self-reported APR within 730 calendar days after entitlement.

## Allowlist and field provenance

The only admitted source column is `ENT_APPROVE_DT1` from the selected entitlement-year APR Table A2 row in the preprocessing contract. It represents the recorded approval date. APR publication may occur later, so this is the recorded event date for retrospective use. The input contract relies on preprocessing to verify row selection and preserve raw-record and snapshot provenance.

| Output | Source and transform | Missing or unseen treatment |
|---|---|---|
| `entitlement_year` | Calendar year of `ENT_APPROVE_DT1` | Median of observed training years |
| `approval_date_missing` | Indicator for a missing or blank approval date | 1 for missing |
| `approval_month_MM` | One-hot encoding of calendar months observed in training | All observed month columns are 0 for missing or unseen months |
| `approval_month_missing` | Dedicated missing month column | 1 for missing |
| `approval_month_unseen` | Dedicated unseen month column | 1 for a valid month absent from training |

The schema and column order remain fixed across validation and scoring. A malformed nonempty date is a schema error. With no observed training dates, fitting fails. The approved cohort already excludes missing entitlement dates. Missing-value handling is defensive and does not make a row eligible. Year may capture reporting and policy changes along with time trends. Interpret it accordingly when evaluating the documented 2023 shift.

Category, tenure, affordability and unit counts, density bonus, coordinates, and outside context stay outside the feature matrix until entitlement-time provenance is established. The entitlement-year row alone does not establish that those fields predate later revisions.

## Prohibited and operational fields

The component rejects every input column other than `ENT_APPROVE_DT1`. Keep permit and occupancy fields (`BP_*` and `CO_*`), `NO_BUILDING_PERMITS`, `NO_OTHER_FORMS_OF_READINESS`, `NOTES`, `PROJECT_NAME`, raw address, APN and tracking ID, source row references, reporting year, report counts, permit timing, late-reporting flags, label or linkage fields, censoring flags, and later-year rows out of the model input. Preserve grouping, eligibility, labels and row lineage outside the matrix. Event IDs stay in the output index for alignment and are excluded from predictors.

## Fit and transform contract

Project the selected rows to the exact one-column schema after joining to the locked split membership by unique event ID. The preliminary preprocessing output includes `source_row` for provenance. Use the approved split manifest's canonical event ID as the frame index, with lineage back to that source row. The transformer takes pandas datetime dates or ISO date strings.

```python
from ml.entitlement_features import DATE_COLUMN, EntitlementFeatures

training = indexed_cohort.loc[training_ids, [DATE_COLUMN]]
features = EntitlementFeatures.fit_training(training, training_ids=training_ids)
x_train = features.transform(training)
x_validation = features.transform(indexed_cohort.loc[validation_ids, [DATE_COLUMN]])
```

The caller supplies the locked training membership independently of the feature frame. Fitting rejects missing, duplicate or extra IDs. This check cannot detect a mislabeled split manifest. Fit a fresh transformer per development fold and keep the fitted state frozen for validation and test. There are no learned values from labels or held-out rows.

## Verification

Fourteen tests passed, including three existing cohort tests. Feature tests use synthetic records and cover restricted columns at fit and transform, incorrect training membership, missing values, unseen months, stable output schema, malformed dates, and compatibility with the preprocessor's datetime type. No feature state was fitted using real APR rows. Repository copies of the gate and temporal audit were unavailable, so their verified scratch copies were used. The repository directory was outside the writable workspace and the implementation was staged separately.

From the repository, after placing the supplied files at their package paths:

```sh
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=. .venv/bin/python -m pytest -p no:cacheprovider -q tests/test_cohort.py tests/test_entitlement_features.py
```
