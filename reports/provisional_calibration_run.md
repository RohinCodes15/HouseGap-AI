# Provisional calibration run (v0): PROVISIONAL, labels unadjudicated

Run 2026-12-04 by Claude Code on explicit user instruction. Development data only. Holdouts (temporal_test, geographic_test) were not opened, scored or used. The training gate is NO-GO; the receipt has `approved: false`.

## Method (follows `reports/calibration.md` protocol)
- Calibrator fit data: grouped out-of-fold predictions on train (2018-2021), `GroupKFold(5)` by `project_group_id`. Preprocessing (`EntitlementFeatures`) and model were refit inside each fold on that fold's training rows only (no fold-held-out row or group used).
- Method comparison data: validation (2022), group-disjoint from train. Methods: uncalibrated, sigmoid, isotonic via `ml/permit_calibration.select_calibration` (support gates as predeclared there; isotonic ran only for logistic regression).
- Models: the frozen majority baseline (see `reports/frozen_model_selection.md`) and the exploratory logistic regression comparator.
- Seeds: LR `random_state` 0; bootstrap seed 0 (1,000 group resamples). GroupKFold is deterministic.
- Command: `PYTHONPATH=. .venv/bin/python calibrate_dev.py data/processed/runs_v0_provisional/calibration` (script copy saved in the output folder).

## Validation results (414 rows, observed rate 0.302)
| Model | Calibrator | Brier | Log loss | ROC-AUC | PR-AUC |
|---|---|---|---|---|---|
| Majority | uncalibrated | 0.21296 | 0.6174 | 0.500 | 0.3019 |
| Majority | sigmoid (selected) | 0.21295 | 0.6174 | 0.500 | 0.3019 |
| Logistic regression | uncalibrated | 0.21396 | 0.6191 | 0.5389 | 0.3210 |
| Logistic regression | sigmoid (selected) | 0.21284 | 0.6172 | 0.5389 | 0.3210 |
| Logistic regression | isotonic | 0.21606 | 0.6236 | n/a | n/a |

Paired group-bootstrap Brier difference (calibrated minus uncalibrated): LR -0.0010, 95% CI [-0.0041, 0.0023] (includes 0); majority -0.000003, CI [-0.000006, 0.00000006]. Neither is a demonstrated improvement.
Discrimination is unchanged by a monotone sigmoid, as expected. Calibration does not add signal.

## Reliability curves (10 equal-width bins; only occupied bins shown: n, mean predicted, observed rate)
- Majority, uncalibrated and calibrated: (414, 0.349, 0.302). One bin, a constant prediction.
- LR uncalibrated: (382, 0.337, 0.309), (32, 0.466, 0.219). Over-predicts, most at the highest-score bin.
- LR sigmoid-calibrated: (414, 0.348, 0.302). All scores collapse into one bin; the fitted sigmoid slope (0.185) flattens the month effects.

## Read this honestly
- The selected frozen model is a constant (majority baseline). Calibration cannot add discrimination or meaningfully change a constant. The majority "sigmoid" was fit on only 4 distinct OOF fold prevalences and is a degenerate no-op; do not use it. Keep the frozen baseline as selected.
- The apparent LR Brier gain is small, within noise, and **not out-of-sample**: the calibration method (and threshold, 0.5) was chosen by minimum Brier on the same validation rows used to report it. Treat it as tuning evidence only. Validation had already been reused for model selection.
- The calibrators are fit on train OOF (2018-2021) and applied to 2022. The pooled train prevalence is 0.349 but validation is 0.302 (2021: 0.315), so a prevalence shift remains; calibration cannot fix that.
- Labels are unadjudicated linkage v2; about 1,954 negatives are unverified. Calibrated probabilities inherit that noise.

## Artifacts (`data/processed/runs_v0_provisional/calibration/`, git-ignored; sha256)
- calibrated_model.json `237a163cb3b58cb822ed5d2e0609122830cd9afc86bf993196210db74edfcc6a` (EntitlementFeatures state, LR coefficients and intercept, sigmoid parameters, majority baseline). Inference reproduced from saved parameters alone; max absolute difference 0.0.
- evaluation.json `3dd9b016bf99fce020c4e571b2392dba1a8c14666675740abc037a357adb2420`
- oof_logistic_regression.csv `9d8c5f9c45d36f7729e55267a4b7ddf738d806bd8649863b9205de792570cde6`
- oof_majority.csv `bde6edbb5b2b5ade8195abe855c71f8effad8a39cb981f35a3591e472cd3e9e5`
- calibrate_dev.py `362c20f6326898d4b411b0bd0088d1ae0281a68d11daee69fb0d13c522279271`
Inputs: same hashes as `reports/provisional_training_run.md`.
