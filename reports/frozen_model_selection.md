# Frozen model selection (v0, PROVISIONAL), frozen 2026-12-04 before any final evaluation

Selection used development results only (train 1,692 rows, validation 414 rows). Holdouts (temporal_test, geographic_test) were not opened, scored or tuned on. Do not revisit this choice after final scoring.

## Decision
**No learned model beats the training-prevalence baseline with statistical support.** Per the protocol ("prefer the simpler candidate when improvements are small relative to uncertainty", `/private/tmp/model_selection.md`), the frozen reference is the **majority/prevalence baseline**. Logistic regression, random forest and LightGBM are carried as **exploratory comparators only**. Opus reviewed this selection and agreed; the evidence below is from `reports/model_comparison_dev.json`.

Evidence (validation, 414 rows, 125 linked = 0.302; group bootstrap over project groups, 1,000 resamples, 95% CI of paired difference vs majority):
| Model | PR-AUC | ROC-AUC | Brier | dPR-AUC vs majority | dBrier vs majority |
|---|---|---|---|---|---|
| Majority | 0.3019 | 0.500 | 0.2130 | n/a | n/a |
| Logistic regression | 0.3210 | 0.539 | 0.2140 | +0.023 [-0.012, 0.067] | +0.001 [-0.003, 0.005] |
| Random forest | 0.3198 | 0.538 | 0.2428 | +0.022 [-0.012, 0.065] | +0.029 [0.017, 0.041] (worse) |
| LightGBM | 0.3230 | 0.548 | 0.2103 | +0.025 [-0.009, 0.069] | -0.003 [-0.007, 0.002] |
All PR-AUC and Brier CIs include 0 except RF Brier, which is significantly worse. Permuted-train-label LR validation ROC: p95 0.551, p99 0.568; observed LR 0.539 is inside the null.

## Suspicious-performance and leakage findings (none found)
- Train/validation project-group overlap: 0. Feature state fit on train only. No performance is high; the issue is lack of signal, not leakage.
- Only approval_month varies in validation (validation year is constant 2022), so every learned model is a 12-level month lookup. Year acts as a recency shift outside the train range (2018-2021): tree models score every validation row as the 2021 rate (~0.315 vs pooled 0.349). LightGBM's small Brier edge comes from that and from early stopping on validation, not month signal.
- RF's selected trial uses class_weight=balanced (mean prediction 0.48 vs observed 0.30), giving ECE 0.179. Selection ranks PR-AUC first, Brier only as tiebreak.
- RF and LightGBM are the best of 8 validation-selected trials (LightGBM also early-stops on validation), so their scores are optimistic and bootstrap CIs understate that.
- Calibration slope/ECE use only 12 score levels and are fragile. No calibration was fitted (no out-of-fold predictions exist).

## Computational cost and interpretability
- Fit/grid time: majority and LR under 0.1 s; RF 4.2 s (8 trials); LightGBM 2.0 s (8 trials). Artifacts: RF 297 KB, LightGBM 449 KB, baselines JSON under 1 KB.
- Interpretability: LR coefficients are per-month and shrink about 75% from train to validation (slope 0.25); RF/LightGBM importance is dominated by entitlement_year (a recency artifact). Majority has nothing to interpret.

## Frozen configuration
- Reference model: majority baseline. linked_probability = 0.3486997635933806 (590/1692), class 0 (`no_link`) for every row. Positive class `linked` (permit linked within 730 days). Threshold 0.5, tie class `linked`. No transformer, no seed.
- Exploratory comparator carried forward: logistic regression, C=1.0, solver lbfgs, max_iter 1000, random_state 0, EntitlementFeatures state median_year 2020.0, months 1-12 (coefficients and intercept in `models.json`).
- RF/LightGBM (exploratory, not selected): seed 42, n_jobs 1, configs in `run1/<model>/configuration.json`.
- Versions: Python 3.15.2, scikit-learn 1.9.1, lightgbm 4.7.0.

## Hashes (sha256)
- baseline `models.json` `692fc383361c96a0d09dd17622a05139fbac3f2325c2203c0f9fae2eda4dbb36`
- baseline `configuration.json` `5c6921680c1078a5c57a2394128473d4e1ca4cc29b1a2c272adeadd55ca44d46`
- baseline `validation_results.json` `2a9e20891d876807d7b49e45efa2e56e9f0e9b6cb954071a9daf702759bf8a21`
- random_forest.joblib `74d5bc0112e2c084e3aa09ba1a0c6b04b48fdc4f065f75cbebddd065e2189607`
- lightgbm.txt `162c01c809450df682127495f8367da07648b802bd781ed60d25bd16fc4be858`
- reports/model_comparison_dev.json `77f8d6d9e20ea70f7eeb19f771a478d91d04cd78098faba4fef475601b19fa8c`
- ml/entitlement_features.py `51bfdcd357b6eb1984a100f490ea9808f9ab6075e5e5906ae40f7dbc1ef51103` (edited for this run: month int cast; the older `828af0fa...` hash in `/private/tmp/model_selection.md` is stale)
- ml/model_baseline.py `18b53398ab3e45f78901c89b74b7c9c87296ccf9fc96301e4d0e890c414f0e32`
- ml/model_random_forest.py `7c4c66a81282d3fe2158fdcf5461f8a078ebeba2f46b17e83fb9fe6aa60d326b`
- ml/model_lightgbm.py `f24e3732a86e9a02cd93cd1ce140a73b2153d0f2d1713ad3149817de15bc303b`
- ml/dataset_splits.py `f49b0b4df061b3e8234af20e99497044a0f4781b3928eff4de2e0669d98d70fc`
- Inputs: dev_runner_input.parquet `f6e66dae...a18a36`, split_membership.csv `dbe28a38...b3268`, release_receipt.json `cb8a6b08...86616` (full values in `reports/provisional_training_run.md`).
Artifacts live in `data/processed/runs_v0_provisional/run1/` (git-ignored).

## Required caveats (attach to any use of this selection)
- Provisional. Labels are unadjudicated linkage v2 (strict precision 55/60). The training gate is NO-GO; the receipt has `approved: false` (the runners accept `decision: GO` only because the provisional flag sets it).
- No learned model beats the training-prevalence baseline with statistical support.
- Features are entitlement-date calendar fields only. Validation is all 2022; year acts only as a recency shift.
- RF and LightGBM scores are optimistic: grid selection and early stopping used validation.
- Calibration was not produced. ECE rests on 12 score levels.
- About 1,954 unresolved or ambiguous negatives are labelled `no_link`. The supported-negatives sensitivity run was not done.
- The frozen baseline predicts 0.349 against a validation rate of 0.302; it will likely be miscalibrated on the 2023 panel too.
- Holdout prevalence counts were already exposed in earlier repo reports (disclosure required).
