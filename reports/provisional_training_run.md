# Provisional training run (v0): PROVISIONAL, labels unadjudicated

Run date: 2026-12-04. Run by Claude Code on explicit user instruction ("BRO TRAIN THE MODEL"), overriding the CLAUDE.md ownership rule for this run.
Training gate: NO-GO (approved). User-authorized PROVISIONAL GO for train and validation only. Release receipt `approved: false`.
Do not report these numbers as validated accuracy. Labels are linkage v2, unadjudicated (strict precision 55/60). Holdouts (temporal_test, geographic_test) were not opened, scored or tuned on.

## Inputs (sha256)
- dev_runner_input.parquet `f6e66daebf6dcb44e868175009f81ac99aaf6f9582082d487afe7b13f0a18a36`
- split_membership.csv `dbe28a380c3c51a391f7ca3bb09204f79dc7ff2ffbb5a2daca125b771f2b3268`
- release_receipt.json `cb8a6b082224beaadd8b9cab8e7bdb6053a610e29b4396233bd3512c8ad86616`
- Train 1,692 rows (590 linked); validation 414 rows (125 linked). Target: permit linked within 730 days.
- Features: entitlement-date calendar features only (`ENT_APPROVE_DT1`). Feature state fit on train only.
- Environment: Python 3.15.2, scikit-learn 1.9.1, lightgbm 4.7.0.

## Commands (repo root)
```
D=data/processed/training_v0_provisional
R=data/processed/runs_v0_provisional/run1
.venv/bin/python -m ml.model_baseline       $D/dev_runner_input.parquet $D/release_receipt.json $R/baseline
.venv/bin/python -m ml.model_random_forest  $D/dev_runner_input.parquet $D/release_receipt.json $R/random_forest
.venv/bin/python -m ml.model_lightgbm       $D/dev_runner_input.parquet $D/release_receipt.json $R/lightgbm
```
Artifacts and per-trial results: `$R/<model>/` (git-ignored). Tests: 72 passed.

## Validation results (selection on validation only)
| Model | Seed | Hyperparameters | PR-AUC | ROC-AUC | Brier |
|---|---|---|---|---|---|
| Majority (train prevalence) | n/a | constant 590/1692 | 0.3019 | 0.5000 | 0.2130 |
| Logistic regression | 0 | C=1.0, lbfgs, max_iter=1000 | 0.3210 | 0.5389 | 0.2140 |
| Random forest (trial 3 of 8) | 42 | 200 trees, depth 3, min_leaf 20, class_weight balanced | 0.3198 | 0.5375 | 0.2428 |
| LightGBM (trial 5 of 8) | 42 | leaves 15, lr 0.03, max_depth 4, L1 0.1, L2 5.0, min_child 20, best_iter 367 (early stop 25 on logloss) | 0.3230 | 0.5485 | 0.2103 |

Validation base rate: 125/414 = 0.302. All models are near chance (ROC-AUC 0.54-0.55). Calendar features carry almost no signal. Most models predict all-negative at the 0.5 threshold (recall 0.0); RF balanced gets recall 0.056.

## Advanced models, runtime and reproducibility
The plan's advanced models are the random forest and LightGBM, each with its bounded 8-trial grid (`/private/tmp/model_selection.md`: "The existing bounded grids are sufficient for the first comparison"). No other advanced model is in the plan. Both were trained in run1 on the identical cohort, features and splits as the baselines, with tuning on development data only.

Rerun to `run2` (same commands, seed 42, n_jobs=1): wall-clock RF 4.2 s, LightGBM 2.0 s (8 trials each, one machine, runner process only).
`validation_results.json` is byte-identical between run1 and run2 for both models. Artifact sha256:
- random_forest.joblib `74d5bc0112e2c084e3aa09ba1a0c6b04b48fdc4f065f75cbebddd065e2189607`
- lightgbm.txt `162c01c809450df682127495f8367da07648b802bd781ed60d25bd16fc4be858`

## Calibration metrics
Not produced. `ml/permit_calibration.py` needs out-of-fold training predictions and no code produces them. Brier above is the uncalibrated score. Fitting calibration on validation would leak.

## Caveats
- Validation was reused for early stopping and grid selection, so scores are optimistic.
- About 1,954 negatives (1,816 unresolved coverage, 138 ambiguous) remain labelled `no_link`.
- Sensitivity run excluding those negatives: NOT done.
- Holdout label counts were already exposed in earlier repo reports.
- Fix made to run: `ml/entitlement_features.py` cast month values to `int` (numpy int32 crashed JSON serialization in the baseline and LightGBM runners). No other pipeline changes.
- Output dir `run1` is a rerun. A first attempt wrote partial files to `data/processed/runs_v0_provisional/{baseline,lightgbm,random_forest}` and can be ignored.
