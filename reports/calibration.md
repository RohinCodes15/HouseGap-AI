# HousingGap permit probability calibration

**NO-GO for fitting and freezing calibration.** The model-selection review found no selected base model, approved development release, or validation predictions. The current environment lacks scikit-learn. Neither final holdout was accessed. There are no calibrated probabilities, measured calibration results, selected threshold, or frozen inference artifacts.

## Staged protocol

Use the permit-linked class within 730 days in self-reported APR. Produce event-aligned, reviewed-group out-of-fold scores for training years 2018–2021, excluding Santa Clara. Each producing fold must exclude the scored event and its group from preprocessing, model fit and early stopping. Keep the selected model family and training configuration fixed. Use a separately scored and group-disjoint 2022 development validation panel to compare calibration methods and thresholds. Reuse of that panel for upstream model selection makes the resulting comparisons tuning evidence. For a prospective replay, also enforce chronological release availability and label maturity in each producing fold.

The staged component checks split roles, years, counties, both label classes, probability validity, unique event IDs and group disjointness. Approval and per-fold OOF provenance must be verified upstream. The component cannot establish OOF provenance from partition names. Its inputs require event ID, project group ID, county, partition, entitlement year, linked-class binary label, and probability.

Compare unchanged probabilities, L2-regularized sigmoid on clipped log odds, and monotone isotonic regression. The provisional, predeclared support gates are at least 20 examples of each class and two distinct scores for sigmoid, and at least 1,000 rows, 100 examples per class and ten distinct scores for isotonic. These are minimum support checks, and reliability bins still need adequate effective group support. Select lowest development Brier score, then log loss, then the simpler method on an exact tie. Report ten equal-width reliability bins with support, mean predicted probability and observed rate. Select the threshold by balanced accuracy on 0.3–0.7 in increments of 0.1, with ties resolved in favor of proximity to 0.5 and then the lower threshold. The classification threshold does not change the probabilities.

After approval and measured selection, freeze the base artifact and feature transformer, probability mapping parameters, threshold, development and OOF provenance hashes, versions and comparison results. Reproduce the selected inference probabilities from the saved parameters before releasing. Keep the final temporal and Santa Clara panels sealed.

## Verification

Six targeted tests passed for Brier and log loss, bin endpoints, the frozen isotonic mapping, invalid probabilities and development partition guards. The actual sigmoid and isotonic fitting paths remain unverified. The repository copy of model selection was unavailable, so its staged copy was used. The repository was read-only, so this implementation and report are staged separately.

```sh
cd ~/HousingGap
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/tmp/housinggap-calibration .venv/bin/python -m pytest -q -p no:cacheprovider /tmp/housinggap-calibration/tests
```
