# HousingGap baseline models

**NO-GO for fitting and evaluation.** The training-readiness decision is still in force. The workspace has the Phase 1 v2 cohort and the staged preprocessing outputs with 2,931 pending labels. The approved, adjudicated development release and verified project-group membership are missing. No model was fitted, no validation scores or model artifacts were generated, and no final holdout rows were read.

## Staged runner

The runner accepts a development-only parquet bound to a GO receipt through `development_sha256`. The receipt must come from an approved export of the locked, post-purge training and validation splits. The parquet contains exactly `event_id`, `project_group_id`, `county`, `partition`, `ENT_APPROVE_DT1`, and `label_status`. The runner accepts only `train` and `validation` rows with resolved `linked` and `no_link` outcomes and checks year coverage, unique events, cross-partition group overlap and exclusion of Santa Clara. A checksum verifies the receipt's binding to the file. It does not verify upstream adjudication or grouping completeness.

The positive class is a building permit linked in self-reported APR within 730 days. The majority model uses the training prevalence as its constant probability and picks the linked class for an exact tie. Logistic Regression uses L2 regularization, `C=1`, `lbfgs`, and at most 1,000 iterations. It uses only the existing entitlement-date transformer, fitted on training rows and frozen for validation. Both models use a fixed 0.5 threshold. Probability scores feed ROC-AUC, PR-AUC as average precision, and Brier score. Class predictions feed accuracy, balanced accuracy, precision, recall and F1. The runner requires both classes in each partition and reports zero precision when no positives are predicted.

A successful run writes separate `configuration.json`, `models.json` and `validation_results.json` files to a new baseline directory. The portable model JSON includes the constant baseline probability and logistic coefficients, intercept, feature order and fitted transformer state.

## Verification and execution

Eight targeted guard tests passed. They covered contaminated development splits, group overlap, unresolved labels, a NO-GO receipt and a checksum mismatch. The current repository environment lacks scikit-learn, so the fit and metric path was not executed. Record the installed scikit-learn version in the run configuration. Use Python and dependencies compatible with the existing feature module.

After the gate reopens and the approved development-only export exists, place the staged files in the repository alongside the entitlement feature module and run:

```sh
cd ~/HousingGap
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=. .venv/bin/python -m pytest -q -p no:cacheprovider tests/test_model_baseline.py
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=. .venv/bin/python -m ml.model_baseline approved_development.parquet development_release.json ml/baseline
```

The repository training-readiness report was unavailable at its requested path. Its staged copy was used. The repository was read-only, so the runner, tests and this report are staged separately.
