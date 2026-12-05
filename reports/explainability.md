# HousingGap explainability

**NO-GO for real explanation exports.** The selected model, calibration state and approved development release are unavailable. The staged explanation component was verified with synthetic scores only. No holdout or frontend was accessed.

## Method

The approved feature contract derives every model input from one source field, the entitlement approval date (`ENT_APPROVE_DT1`) from the APR Table A2 entitlement-year row. Treat the year, observed-month indicators, missing flags and unseen-month flag as one group. This prevents combinations such as an observed month and a missing date when the explanation replaces feature values. The component preserves the exact frozen model feature names and supports only that schema.

For a fixed reference of approved training examples, compute the mean of their **calibrated** predicted probabilities. With one source group, the exact Shapley contribution is the project's calibrated probability minus this mean. The reference plus contribution reconstructs the calibrated prediction. A contribution of 0.10 is 10 percentage points. The global export reports mean absolute contribution over the supplied development sample and the number of missing dates. With one source it shows how much scores vary from the reference. It cannot rank individual calendar transformations or establish what would happen if an entitlement date changed. Reporting changes, policy, and calendar trends may all underlie the association.

## Structured output and alignment

`explain_development` returns a JSON-serializable payload with schema, model and release identifiers, method, probability target, source and units, training reference counts, global summary, and project records keyed by event ID. Missing dates are null in the export and carry a missing flag. All imputation and unseen-month treatment come from the frozen scorer. The 730-day prediction is for a permit linked in self-reported APR.

Pass the selected, calibrated scorer and its exact feature columns, bound to the approved release and verified split manifest. For a stable baseline across exports, include the same full approved training reference each time. The scorer must return an indexed series in input order. Split and year checks exclude final panels, and prediction index checks catch reordered or missing scores. The module trusts upstream artifact identity and split provenance. Before publishing real output, compare its probabilities to the frozen inference pipeline on development events and verify the release hashes. The serialized example is synthetic.

## Verification

Fourteen tests passed across the feature and explanation suites, including three explanation regressions for additivity, missing dates, input-order stability, scorer alignment, holdout exclusion and feature restrictions. The real model alignment check remains blocked. Repository copies of the prerequisite reports were unavailable, so their staged copies were used. The repository was read-only.

```sh
cd ~/HousingGap
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/tmp/housinggap-explanations:/tmp/housinggap-features .venv/bin/python -m pytest -q -p no:cacheprovider /tmp/housinggap-explanations/tests /tmp/housinggap-features/tests
```
