# HousingGap final evaluation

**NO-GO. Final evaluation did not run.** The training readiness review records 2,931 pending candidate labels. The model-selection review records no selected model, and the calibration review records no frozen inference artifact or threshold. The only split membership file found in the inspected paths was a synthetic example. No temporal or Santa Clara holdout rows were opened or scored.

Repository copies of the three prerequisite reports were unavailable. I used their previously staged copies and checked the repository and staged model directories for release receipts, split manifests, and fitted artifacts. The repository reports directory was outside the writable workspace. The companion JSON records the blocked evaluation with null outcome fields.

## Evaluation protocol

Verify the approved cohort release and final membership hashes, reviewed project-group isolation, and the frozen model, feature state, calibration, class orientation and threshold before opening either holdout. Score the 2023 temporal panel outside Santa Clara and the Santa Clara geographic panel separately. Keep Santa Clara 2023 only in geography. Reconcile exclusions and class support against the locked manifests.

Report sample and project-group counts, class distributions, confusion matrices with actual rows and predicted columns, and accuracy, balanced accuracy, precision, recall, F1, ROC-AUC, PR-AUC as average precision and Brier score. Compare on identical rows against the training-majority class and the constant training-prevalence probability. Use paired project-group bootstrap intervals for metric differences and disclose the number of usable resamples. Report undefined metrics as null with the reason and note when small panels or too few independent groups make intervals unreliable. The positive class is a permit linked within 730 days in self-reported APR.

## Existing descriptive evidence

The temporal audit recorded a provisional v2 negative-label rate of 78.01% in 2023 versus 65.79% in 2018–2022. The gap persisted after restricting to 2025 reporters and adjusting for unit-category mix. Those diagnostics cannot distinguish reporting lag, missed links, or actual changes in conversion. The provisional geographic inventory included 183 Santa Clara events spanning six years, including 32 from 2023. A pooled result would mix geography, year and project composition. Report predeclared year and unit-category slices with support, and treat the three Cupertino events as case studies. These prior audit figures are descriptive and must not be reported as final evaluation counts or scores.

Keep thresholds, calibration and model choice fixed regardless of either final panel's performance.
