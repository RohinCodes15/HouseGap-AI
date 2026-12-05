# HousingGap LightGBM

**NO-GO for fitting and scoring.** Training readiness records 2,931 pending labels. An approved development release with adjudicated permit links and reviewed project groups is unavailable. The repository environment also lacks LightGBM and scikit-learn. No model or validation results were generated. Neither final holdout was accessed.

## Staged run protocol

The runner reuses the baseline loader and its development split checks, the entitlement-date transformer, and the Random Forest runner's metric and selection functions. Input is a development-only parquet bound by SHA-256 to its GO receipt. Fit the feature transformation on training rows and freeze it for validation. The positive class is a permit linked within 730 days in self-reported APR.

The deterministic CPU grid crosses 7 or 15 leaves, a learning rate of 0.03 or 0.07, and L2 penalties of 1 or 5. All eight trials use depth at most 4, at least 20 training samples per leaf, and an L1 penalty of 0.1. Each trial runs up to 400 boosting rounds and stops after 25 rounds without validation log-loss improvement. Predictions and the saved booster use the best iteration. Select the trial with highest validation average precision, then lowest Brier score, then fixed grid order. These validation scores are for tuning.

The runner reports accuracy, balanced accuracy, precision, recall, F1, ROC-AUC, PR-AUC as average precision, and Brier score. Class predictions use a fixed 0.5 threshold. It writes a native booster, a JSON feature state and column order, a separate configuration, and all validation trials into a new LightGBM output directory.

## Verification

Thirteen tests passed across the staged runners. The two LightGBM-specific tests verify the bounded regularized grid and that a NO-GO receipt blocks row access and artifact creation. The LightGBM fit, early stopping callback and metric execution remain untested in this environment.

After the gate reopens, use the approved development-only export and an environment with LightGBM and scikit-learn. Place the staged LightGBM files alongside the previously staged feature, baseline and Random Forest modules. Run from the repository root:

```sh
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=. .venv/bin/python -m pytest -q -p no:cacheprovider tests/test_model_lightgbm.py tests/test_model_baseline.py tests/test_model_random_forest.py
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=. .venv/bin/python -m ml.model_lightgbm approved_development.parquet development_release.json ml/lightgbm
```

The repository copy of the training-readiness report was unavailable, so its staged copy was used. The repository was outside the writable workspace. This package contains only LightGBM files.
