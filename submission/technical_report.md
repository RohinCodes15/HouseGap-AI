# HousingGap AI: technical report (one page)

**Problem.** Cities approve housing long before anyone pulls a building permit. For Cupertino, one project (Vallco) holds 1,201 of the 1,205 lower-income homes approved from 2018 to 2023, and the city ranks 13th of 16 Santa Clara County places on lower-income homes reported this cycle. HousingGap asks a narrow question: for an approved project with deed-restricted lower-income homes, how likely is it that no building permit is linked within 730 days?

**Data.** California HCD Annual Progress Reports (Table A2, 928,175 rows, 2018 to 2025) and HCD RHNA progress files (cycles 5 and 6), from data.ca.gov (APR listed CC0, RHNA listed public domain). Reports are self-reported by cities and not audited by HCD. Cohort: 3,301 entitlement events, 2,944 in the primary labelled cohort (entitled 2018 to 2023, window fully observed). Permits are linked to entitlements by APN plus tracking id; a 60-pair audit by an independent reviewer found 55 strictly correct (91.7%).

**Label.** `stalled` = no permit linked within 730 days in self-reported data. This includes permits that were never reported or never linked, so it is not confirmed stalling. 68.2% of the primary cohort is labelled this way.

**Preprocessing and leakage control.** Features come only from the entitlement-year row. `BP_*`, `CO_*`, `NOTES`, project names and tracking-id text are excluded. Non-deed-restricted lower-income units (mostly accessory units) are kept out of the target.

**Model.** A logistic regression written for this data (`ml/train.py`): 13 features (tenure, unit type, log counts of lower-income, moderate and above-moderate homes, lower-income share, density bonus, and a smoothed county prior). Regularisation is chosen on 2022. A 100-refit bootstrap gives a range. It runs in the browser; a test checks it matches the Python model on 25 real rows.

**Evaluation (from `reports/model_evaluation.json`).**

| Check | Model | Baseline |
|---|---|---|
| 2023 temporal test, 582 projects: ranking (AUC) | 0.67 (95% range 0.62 to 0.72) | 0.50 (average guess); 0.57 (unit type only) |
| 2023 error (Brier) | 0.169 | 0.186 (average guess) |
| Geographic holdout, Santa Clara County, 183 projects, model fit without it: AUC | 0.83 (0.78 to 0.89) | 0.72 (unit type only) |
| Santa Clara, 5+ unit projects only (136): AUC | 0.74 | |
| Santa Clara, accessory units only (40): AUC | 0.58 | |

AUC measures ranking, not accuracy: 0.83 does not mean 83% of predictions are right. Most of the Santa Clara figure comes from telling accessory units from large buildings.

**Explainability.** Each estimate shows a range and the factors pushing it up or down, with a text equivalent for every bar.

**Limitations.**
- Calibration is poor on 2023: the model expected a 31% chance of a linked permit and 22% had one; it was too optimistic in all five calibration groups. Late reporting is a possible cause but is not established (a check limited to jurisdictions reporting through 2025 still gives 78% no link).
- 2023 has 78% no link versus about 65% earlier: label drift or reporting lag.
- Splits are not yet grouped by project or subdivision, so figures may be optimistic.
- Cupertino has 3 labelled events, all one project. No Cupertino-specific accuracy is claimed; the model is statewide.
- Formal release gate: the separate backend evaluation did not run (labels still pending adjudication), and the backend serves no model. The in-app model is an exploratory, provisional result.
- Factors are associations, not causes. A linked permit is not a completed home. Not a permit decision tool.

**Civic impact and planning use.** The app puts Cupertino beside its 15 Santa Clara County neighbours using plain counts (lower-income homes reported against target, and how much rides on the single largest project). The model can help staff decide which approved projects to check first for missing permit reports, and shows why a project looks unusual. Turning project estimates into a city-level expected-delivery figure against remaining RHNA is the intended next step and is not built.


## Why performance is modest
Plain accuracy is not our headline. In 2023, 78% of projects had no permit linked, so always predicting "no permit" scores 78%; our model scores 77.1% on that year, level with the baseline. On a county it never saw (Santa Clara, 183 projects) it scores 77.6% against a 61.7% baseline, with a ranking score (AUC) of 0.83 (0.78 to 0.89). The decision threshold was chosen on 2022 only. These accuracy figures were computed on 2026-12-04 with the `ml/train.py` split and are not in `reports/model_evaluation.json`.

Reasons it is not higher: (1) self-reported data, so unreported or unmatched permits look like "no permit" and linkage is unadjudicated; (2) the no-permit share rose every year, 58% in 2018 to 78% in 2023, and the model expected 31% linked where 22% were; (3) the approval record has few fields and cannot see financing, market conditions or developers; (4) small data: 2,944 projects, 582 in the 2023 test, 3 in Cupertino. We tried recency weighting, a year trend, a jurisdiction prior, random forests and gradient boosting on 2021 and 2022 validation; each moved accuracy by about 1 to 2 points, so we kept the simple, explainable logistic regression.
