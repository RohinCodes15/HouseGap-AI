# Provisional explanations (v0): PROVISIONAL, association only, development data

Run 2026-12-04 by Claude Code on explicit user instruction. Explanations cover development rows only (train 1,692 + validation 414 = 2,106 events). Holdouts were not read. No model was retrained, saved or changed, and the holdout results in `reports/provisional_holdout_evaluation.md` (sha256 of the JSON `03e1431f...` unchanged) were not touched. The training gate is NO-GO; labels are unadjudicated.

## What is explained
- **Selected frozen model: majority baseline.** It scores every project 0.3487. Exact attribution is therefore zero everywhere: reference 0.3487, contribution 0.0, mean absolute contribution 0.0. The honest explanation is "the model uses no project information." Nothing here should be presented as a driver of conversion.
- **Exploratory logistic regression comparator** (sigmoid-calibrated, saved artifact). Exported so the application can render real explanation shapes. It is not the selected model, and it showed no reliable lift on the 2023 holdout.

## Method
`ml/permit_explanations.explain_development` (exact single-source Shapley). Every model input derives from one field, `ENT_APPROVE_DT1`, so the exact attribution is the project's calibrated probability minus the mean calibrated probability of the training reference. Contributions are in probability points (0.10 = 10 points). It cannot rank individual calendar transformations (year, month indicators).
A supplementary month table gives the LR's predicted probability if the approval month were m (year 2022).

## Verification
| Check | Majority (frozen) | LR (exploratory) |
|---|---|---|
| Schema (`Explanation` and `GlobalExplanation` in `api/openapi.yaml`), 2,106 + 1 objects | 0 errors | 0 errors |
| Additivity: reference + contribution = calibrated probability | max error 0.0 | max error 0.0 |
| Efficiency: mean train contribution = 0 | 0.0 | -4e-17 |
| Independent recompute from saved artifact vs exported probabilities | max diff 0.0 | max diff 0.0 |
| Row-order invariance (shuffled input) | max diff 0.0 | max diff 0.0 |
| Mean / max absolute contribution (probability points) | 0.0 / 0.0 | 0.0064 / 0.0210 |
The schema check used a small in-script validator over the OpenAPI component schemas (`jsonschema` is not installed).

## Importance stability (LR; 200 grouped bootstrap refits, in-memory diagnostics only)
- Month ranking is **not reliable.** Mean pairwise Spearman across bootstrap refits is 0.45, versus -0.005 for permuted labels. Rank agreement is only moderate, and bootstrap resamples share most rows with the saved model, so this flatters stability.
- **Split-half replication fails:** the month effect ranking from 2018-2019 vs 2020-2021 has Spearman -0.03.
- The whole spread of month effects (0.028 probability points range) is smaller than the bootstrap standard deviation of a single month's effect (0.032-0.046).
- Only March has a consistent sign across bootstraps (100% agreement); the other months range from 51% to 92%.
- Reading: month "importance" is mostly sampling noise. Do not present a ranking of months to users as a finding.

## Feature availability at entitlement time
- Model input is a single column, `ENT_APPROVE_DT1`, the recorded entitlement approval date in the entitlement-year Table A2 row. No `BP_*`, `CO_*`, label, notes, name or later-year fields reach the model (checked: no prohibited-prefix feature columns). Dev dates run 2018-01-02 to 2022-12-30.
- `approval_date_missing`, `approval_month_missing` and `approval_month_unseen` are constant 0 in development, so they carry no information.
- Availability holds **by construction**, not by independent timestamps. `entitlement_year` is a calendar-trend proxy and sits outside the training range (2018-2021) for 2022-2023.

## Association, not causation
Each explanation is a predictive association between the entitlement approval date and the model's output. It does not show that moving a project's date or month would change its chance of a permit. Reporting practice, jurisdiction policy, label coverage and calendar trends can all produce the pattern. Every exported object carries `association_only: true` and `provenance: "modeled"`.

## Limitations
- The selected model is constant, so there is nothing to explain at project level. LR explanations are exploratory.
- Labels are unadjudicated and about 90% of negatives are unverified.
- With one source group, attribution cannot say which calendar component (year vs month) drives a score. Stability analysis shows the month detail is noise.
- Explanations were produced for development rows only. Scoring new or holdout projects needs the same frozen artifact, and the holdouts are already spent.

## Artifacts (`data/processed/runs_v0_provisional/explanations/`, git-ignored; sha256)
- global_explanation.json `55a315645d375457b448c754f76c38d472c1fe1de72b6d94ba08c2e5ae90a3f1`
- project_explanations_majority_frozen.json `343dcf10a2087bc83814e72dec195102963fd671a8fdb7b5b3e40d4e0a20d5b1`
- project_explanations_logistic_regression_exploratory.json `44da41f0537645b67bd2a8cae3d5f3a73eb4a47b36d3a0f3144e3eaae878cc73`
- supplementary_month_effects.json `27b87308c919432f1171577a56241c58ea9010213727f4a4f6c10c592acae9ee`
- validation_report.json `b2220a476295a8186fa67ddb3132af195faa98fec86e3c24128a2269a783a3d8`
- explain_dev.py `8ddd067b4e9794b2014c1b7cb90d280f9050d62a6d6df8770a0572ae271d29a6`
Reproduce: `PYTHONPATH=. .venv/bin/python explain_dev.py <new_dir>` from the repo root (verifies frozen artifact hashes first).
