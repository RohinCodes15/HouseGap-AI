# HousingGap Random Forest

**NO-GO for fitting or scoring.** The training readiness report records 2,931 pending labels. The workspace lacks an approved adjudicated development release with reviewed project and subdivision groups. The current Python environment also lacks scikit-learn. No fitted artifact or validation scores exist, and final holdouts were not accessed.

## Staged protocol

- Reuse the baseline runner's approval receipt, checksum, development schema, year, county and group guards. Fit the existing entitlement-date transformer on training rows only.
- Compare eight combinations of depth (3 or 6), minimum samples per leaf (5 or 20), and class weighting (none or balanced). Use 200 trees, seed 42, and one worker in every trial. Balanced weights are computed by scikit-learn from the training labels.
- Select the highest validation average precision, breaking ties by lower Brier score and then fixed grid order. Validation scores are tuning results. The threshold for class metrics is fixed at 0.5.
- Report accuracy, balanced accuracy, precision, recall, F1, ROC-AUC, PR-AUC as average precision, and Brier score for every trial. The positive class is a permit linked in self-reported APR within 730 days.
- Write the selected estimator and its fitted feature transformer to `random_forest.joblib`, save the run configuration to `configuration.json`, and retain all validation trials in `validation_results.json`. Use a new directory separate from the baseline artifacts.

## Verification

Eleven tests passed, including three Random Forest tests for weighting pairs, deterministic trial selection, and blocking a NO-GO receipt before reading data or writing artifacts. The fitting and metric paths were not executed.

After approval, place the staged Random Forest files alongside the feature and baseline modules, and use an environment with scikit-learn installed. Run from the repository root:

```sh
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=. .venv/bin/python -m pytest -q -p no:cacheprovider tests/test_model_random_forest.py tests/test_model_baseline.py
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=. .venv/bin/python -m ml.model_random_forest approved_development.parquet development_release.json ml/random_forest
```

The repository copy of the training readiness report was unavailable. Its staged copy was used. The repository is outside the writable workspace, so these Random Forest files are staged separately.
