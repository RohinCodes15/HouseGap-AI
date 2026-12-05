# HousingGap AI: which approved affordable homes never get a building permit?

Sarthak Aggarwal, Rohin Pidathala, Roshan Challa. Advanced division.

## Problem
Bay Area cities approve affordable homes, but approval is not a building permit. Cupertino's 6th-cycle housing plan assigns 1,880 homes to very-low and low-income households, and the city has reported 82 so far. Planners and residents cannot easily see which approved projects are likely to stall. We built a tool that estimates, for one approved project, the chance that a building permit is linked within 730 days, and shows the reasons and an honest range.

## Dataset
California Housing and Community Development (HCD) Annual Progress Reports (Table A2) and RHNA progress files, downloaded from the state open-data portal and pinned by file hash. Our cohort is 2,944 entitled projects with deed-restricted lower-income homes, approved 2018 to 2023. A project whose 730-day window is not fully observed is dropped, never labelled "no permit". Permits are linked to approvals by tracking ID and parcel number, and a hand audit of 60 linked pairs checked the matching (recorded in `HANDOFF.md`). Features use only what is known at approval; no permit, certificate-of-occupancy or notes fields are used, to avoid leakage. The label means "no permit linked in self-reported data", not "confirmed stalled".

## Model
We trained our own logistic regression (scikit-learn, `ml/train.py`). Inputs: county (as a smoothed prior), unit type, lower-income, moderate and above-moderate home counts, owner or rental, density bonus. We chose the regularisation strength on 2022, refit on 2018 to 2022, and tested on 2023 projects the model never saw. A 100-refit bootstrap gives each estimate a range. The model is exported to JSON and runs in the browser, with a test that Python and browser scores match. A separate optional chat uses a small pretrained language model only to reword answers; every number comes from our model.

## Results
| Check | Our model | Baseline |
|---|---|---|
| 2023 test, 582 projects, ranking score (AUC) | 0.67 (95% range 0.62 to 0.72) | 0.50 (always guess the average) |
| 2023 test, error (Brier) | 0.169 | 0.186 |
| Santa Clara County held out of training, 183 projects, AUC | 0.83 | 0.72 (unit type only) |

The Santa Clara score is mostly the model telling small accessory units from large buildings. Among 5+ unit projects it is 0.74. On 2023 the model under-predicts "no permit": in the group predicted near 78% no-permit, 92% actually had none linked.

## Why performance is modest, and how to improve
The data is self-reported by cities, so an unreported or unmatched permit looks the same as no permit. 2023 shows more "no permit" than earlier years (78% versus about 65%), partly because permits are still being reported. Restricting to jurisdictions that reported through 2025 barely changes the score (AUC 0.67), so lag alone does not explain the modest result. Cupertino has only 3 labelled events, so we make no Cupertino-specific accuracy claim. Next steps: compare gradient-boosted trees and a calibrated model, add local zoning and parcel data, re-estimate once 2025 reports finish arriving, and recalibrate for the 2023 shift.

## The tool
A web app anyone can open: Predict (estimate, reasons, range), Scenarios (change a project and see the estimate move, labelled hypothetical), a Bay Area county comparison, a printable one-page city brief for planners, and a guided tour. Every figure is labelled Observed, Modeled or Hypothetical. It runs fully in the browser with no server and no API key. Code and run steps are in the GitHub repository README.
