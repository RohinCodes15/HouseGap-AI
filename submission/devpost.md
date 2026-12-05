# HousingGap AI: Devpost description

## Inspiration
Approving a housing project is not building it. In Cupertino, one project, Vallco, holds 1,201 of the 1,205 lower-income homes the city approved from 2018 to 2023, and Cupertino ranks 13th of 16 Santa Clara County places on lower-income homes reported this cycle (82 of its 1,880 target when our data was pulled). Planners and residents need to see where approvals are not turning into permits, and why.

## What it does
HousingGap AI is a static web app built on California's public housing progress reports.
- **Neighbors:** Cupertino next to the other 15 places in Santa Clara County: lower-income homes reported against target, and how concentrated each place's approvals are. Plain counts, no model.
- **Predict:** describe an approved project and get the chance that a building permit is linked within 730 days, a range from 100 bootstrap refits, and the factors behind it. It runs entirely in your browser.
- **Dashboard, Methodology and Brief:** observed figures, the label definition, the evaluation, and a one-page city brief with a CSV download.
Every number is tagged Observed, Modeled or Hypothetical.

## How we built it
Python pipeline over HCD Annual Progress Reports and RHNA progress files: entitlement cohort of 2,944 labelled projects, permits linked by APN plus tracking id (60-pair audit: 91.7% strict precision), features only from the entitlement-year row to prevent leakage. A logistic regression with a smoothed county prior is trained in `ml/train.py` and exported as JSON. The frontend is React, TypeScript and Vite; tests check that the browser model matches Python.

## Evaluation we are proud of
We tested on data the model never saw, two ways. Temporal: trained on earlier years, tested on 2023 (582 projects), ranking score (AUC) 0.67 with a 95% range of 0.62 to 0.72. Geographic: trained without Santa Clara County, scored on its 183 projects, AUC 0.83 (0.78 to 0.89) against 0.72 for a unit-type-only baseline. We report the weak parts as plainly: among 5+ unit projects the geographic AUC is 0.74, for accessory units 0.58, and on 2023 the model was too optimistic in every calibration group (expected 31% linked, observed 22%). AUC is a ranking score, not an accuracy percentage.

## Community alignment
Cupertino has only 3 labelled events, so we do not claim Cupertino-specific accuracy; the model is statewide and Cupertino is a case study. The label means "no permit linked within 730 days in self-reported data", never "confirmed stalled", and a permit is not a completed home. The app says it is not a permit decision tool. Content is tagged by provenance with shape as well as colour, and every chart has a table and text equivalent.

## Feasible planning use
Staff can use the estimates to choose which approved projects to check first for missing permit reports, and the neighbour comparison to see what is different about Cupertino's pipeline. A city-level expected-delivery view against remaining RHNA is the next step and is not built.

## Challenges
Self-reported data with unlinked records, a 2023 label drift we could not fully explain, and splits not yet grouped by project.

## What we learned
Honest evaluation matters more than a big number: the stronger geographic result mostly reflects easy contrasts, and we say so.

## What's next
Grouped splits, adjudicated labels, verified Cupertino housing-element facts, and aggregating project estimates to a city shortfall with uncertainty.

## Built with
Python, scikit-learn, pandas, React, TypeScript, Vite, Vitest. Data: California HCD APR and RHNA progress (data.ca.gov).


## Why performance is modest
Plain accuracy is not our headline. In 2023, 78% of projects had no permit linked, so always predicting "no permit" scores 78%; our model scores 77.1% on that year, level with the baseline. On a county it never saw (Santa Clara, 183 projects) it scores 77.6% against a 61.7% baseline, with a ranking score (AUC) of 0.83 (0.78 to 0.89). The decision threshold was chosen on 2022 only. These accuracy figures were computed on 2026-12-04 with the `ml/train.py` split and are not in `reports/model_evaluation.json`.

Reasons it is not higher: (1) self-reported data, so unreported or unmatched permits look like "no permit" and linkage is unadjudicated; (2) the no-permit share rose every year, 58% in 2018 to 78% in 2023, and the model expected 31% linked where 22% were; (3) the approval record has few fields and cannot see financing, market conditions or developers; (4) small data: 2,944 projects, 582 in the 2023 test, 3 in Cupertino. We tried recency weighting, a year trend, a jurisdiction prior, random forests and gradient boosting on 2021 and 2022 validation; each moved accuracy by about 1 to 2 points, so we kept the simple, explainable logistic regression.
