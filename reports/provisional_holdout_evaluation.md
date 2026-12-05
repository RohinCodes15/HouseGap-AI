# Provisional holdout evaluation (v0): PROVISIONAL, labels unadjudicated, holdouts now SPENT

Run once on 2026-12-04 by Claude Code after the user explicitly chose "Open them now, provisional", overriding the AGENTS.md rule that holdouts open only after an approved release. The training gate is NO-GO; the receipt has `approved: false`; labels are unadjudicated linkage v2 (strict precision 55/60). Do not report these numbers as validated accuracy.
The temporal_test and geographic_test holdouts are no longer untouched. Nothing was refit, tuned or thresholded on them. Per-row holdout labels and predictions were not written to disk, only aggregates.

## Evaluated models (frozen artifacts, sha256 verified before scoring)
- **majority_frozen**: constant 0.3487 (train prevalence), the frozen selection (`reports/frozen_model_selection.md`).
- **lr_uncalibrated** and **lr_sigmoid_calibrated**: exploratory logistic regression comparator and its sigmoid calibrator, exactly as saved in `calibration/calibrated_model.json` (`237a163c...`). Baseline `models.json` `692fc383...`. RF and LightGBM were not scored.
- Threshold 0.5 (frozen, not chosen on holdouts). Group bootstrap by `project_group_id`, 1,000 resamples, seed 0, 95% percentile CIs.

## Cohorts and class distributions
| Holdout | Rows | Groups | Linked | No link | Prevalence (95% CI) |
|---|---|---|---|---|---|
| temporal_test (2023, outside Santa Clara) | 546 | 540 | 120 | 426 | 22.0% (18.3-25.5) |
| geographic_test (Santa Clara 2018-2023) | 183 | 173 | 70 | 113 | 38.3% (31.5-45.3) |
Reference: train 2018-2021 34.9% (590/1,692); validation 2022 30.2% (125/414). No unresolved labels in either holdout.

## Results (point estimate [95% CI])
| Holdout | Model | PR-AUC | ROC-AUC | Brier | Mean predicted vs observed |
|---|---|---|---|---|---|
| temporal | majority | 0.220 [0.183, 0.255] | 0.500 | 0.1881 [0.1771, 0.1987] | 0.349 vs 0.220 |
| temporal | LR uncalibrated | 0.232 [0.186, 0.289] | 0.491 [0.431, 0.552] | 0.1892 [0.1783, 0.2007] | 0.349 vs 0.220 |
| temporal | LR sigmoid | 0.232 [0.186, 0.289] | 0.491 [0.431, 0.552] | 0.1880 [0.1773, 0.1986] | 0.349 vs 0.220 |
| geographic | majority | 0.383 [0.315, 0.453] | 0.500 | 0.2373 [0.2169, 0.2587] | 0.349 vs 0.383 |
| geographic | LR uncalibrated | 0.466 [0.366, 0.579] | 0.569 [0.477, 0.649] | 0.2362 [0.2161, 0.2585] | 0.346 vs 0.383 |
| geographic | LR sigmoid | 0.466 [0.366, 0.579] | 0.569 [0.477, 0.649] | 0.2368 [0.2165, 0.2580] | 0.348 vs 0.383 |

Paired differences vs the majority baseline (group bootstrap):
- Temporal: LR PR-AUC +0.015 [-0.017, 0.056]; Brier uncalibrated +0.0011 [-0.0024, 0.0043], sigmoid -0.0001 [-0.0007, 0.0005]. No difference.
- Geographic: LR PR-AUC +0.090 [0.012, 0.178]; Brier uncalibrated -0.0011 [-0.0079, 0.0053], sigmoid -0.0005 [-0.0017, 0.0006]. The PR-AUC interval excludes 0, but ROC-AUC [0.477, 0.649] includes 0.5 and Brier shows no gain. Treat as a possible weak signal, not a finding: this is one of 8 paired comparisons (2 holdouts, 2 metrics, 2 LR variants), is not confirmed by Brier or ROC-AUC, and none of it can be re-run.

## Confusion matrices (threshold 0.5)
Every model predicts `no_link` for every row (all probabilities below 0.5):
| Holdout | TN | FP | FN | TP |
|---|---|---|---|---|
| temporal | 426 | 0 | 120 | 0 |
| geographic | 113 | 0 | 70 | 0 |
Accuracy equals the no-link share (78.0% temporal, 61.7% geographic); recall for linked is 0 in both.

## Calibration (diagnostic, not fitted)
- Temporal: all 546 rows are predicted about 0.349; observed 0.220. Every model over-predicts conversion by about 13 points. LR uncalibrated slope 0.29 (month signal does not transfer); sigmoid slope 1.55, intercept -0.30 (the sigmoid maps scores into one 0.349 bin).
- Geographic: predicted 0.346-0.349 vs observed 0.383, an under-prediction of about 3.5 points. LR uncalibrated slope 0.82, two bins: (166, 0.334 predicted, 0.380 observed) and (17, 0.466, 0.412).
- The sigmoid calibrator collapses all scores into a single bin on both holdouts and does not improve Brier meaningfully (CIs include 0).

## Distribution shift (descriptive only; nothing tuned against it)
- **Prevalence drifts and does not match the training prevalence.** Linked rate by entitlement year, non-Santa-Clara dev plus holdouts: 2018 40.8%, 2019 32.2%, 2020 35.5%, 2021 31.5%, 2022 30.2%, 2023 22.0%. Santa Clara by year: 2018 64.0%, 2019 55.6%, 2020 38.5%, 2021 32.0%, 2022 28.6%, 2023 18.8%. Both series fall over time. A prevalence of 0.349 is correct for no holdout year.
- **Year range.** Temporal rows are 100% outside the training year range (2018-2021); 36.6% of Santa Clara rows are (2022-2023). Trees would have treated them as 2021; LR's year coefficient is near zero.
- **Calendar-month mix** differs only modestly from train: total variation distance 0.095 (temporal), 0.090 (geographic), 0.124 (validation).
- **Label quality, which is the likely confound.** Of the 426 temporal negatives, 394 (92.5%) are "Unresolved coverage" (no APR evidence either way), 20 ambiguous dated candidates, 4 unresolved permit timing, 8 APR-supported. Santa Clara: 100 of 113 negatives (88.5%) are unresolved coverage. These are labelled `no_link` without verification. A falling linked rate is consistent with a real decline, but also with permits not yet reported or linked for recent years. The data cannot separate these. Only 0.4% of temporal rows have under two years of recorded follow-up, so a simple follow-up-length check does not explain it, but reporting lag can still affect it. Contested-credit events are 2.4% (temporal) and 2.7% (Santa Clara).
- Because 2023 is also the youngest cohort, **temporal drift, label maturity and Santa Clara regional difference are confounded** and cannot be separated here.

## Actual generalization performance
- The frozen reference model is a constant, so it has no discrimination (ROC-AUC 0.5). Its out-of-sample error comes entirely from prevalence drift: it over-predicts the 2023 conversion rate by 13 points and under-predicts Santa Clara by 3.5 points. Brier 0.188 (temporal) and 0.237 (geographic) are simply the binomial variance at the observed prevalence plus that offset.
- The exploratory logistic regression shows no reliable lift on the temporal holdout (ROC-AUC 0.491, CI spanning 0.5). On Santa Clara it has a possible weak PR-AUC lift (+0.09, interval excludes 0) with ROC-AUC 0.57 whose interval includes 0.5. Calendar-month features alone do not generalize across time.
- Net: with these features and labels there is no demonstrated predictive skill beyond the base rate, and the base rate itself shifts by year and region.

## Limitations
- Provisional and unadjudicated labels; about 90% of negatives are unverified. Gate NO-GO.
- The holdouts were opened before an approved release, so no approved-release result exists; any later approved evaluation can no longer be a clean holdout (holdout prevalence was also visible in earlier reports).
- Features are entitlement-date calendar fields only; the model cannot represent project characteristics.
- Small counts (70 and 120 linked events), group bootstrap CIs are wide, and the many comparisons make a single interval excluding 0 weak evidence.
- Santa Clara pools 2018-2023; geographic and temporal effects are mixed there.
- Threshold fixed at 0.5 means no model produces any positive prediction; no precision or recall can be reported for the linked class.

## Artifacts (`data/processed/runs_v0_provisional/holdout_eval/`, git-ignored; sha256)
- holdout_evaluation.json `03e1431f97edb9815c9b725595907255723882e81a1b2081697c6606aeda53ec`
- holdout_eval.py `01dc36c6bab79a086ff58d19e6841845df0bca92d1dc5f244d73d674167a04eb`
Reproduce: `PYTHONPATH=. .venv/bin/python holdout_eval.py <new_dir>` from the repo root (verifies frozen artifact hashes first). Holdout rows are rebuilt in memory by `scripts/build_training_dataset.py`'s `build()`.
