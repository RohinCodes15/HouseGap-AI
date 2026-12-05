# Video script (target 3 to 4 minutes)

Rules from the challenge: explain the model, demonstrate how it works, show our names, never say or show a school name. Read every number against `reports/model_evaluation.json` before recording. Record the screen at 1440 px wide with the app already loaded (`npm run build && npm run preview`, or `npm run dev`).

| Time | On screen | Say |
|---|---|---|
| 0:00 to 0:15 | Title card: "HousingGap AI" and the three names | "We are Sarthak Aggarwal, Rohin Pidathala and Roshan Challa. This is HousingGap AI, our entry in the Advanced division." |
| 0:15 to 0:45 | Landing: "Approved is not built", the 68-of-100 number and dot grid | "Bay Area cities approve affordable homes, but approval is not a building permit. In California's public records, about 68 of every 100 approved affordable projects have no building permit linked within two years. Not linked, because some permits are never reported. That is a gap planners cannot easily see." |
| 0:45 to 1:05 | Bay Area county panel, then Cupertino stat | "Here are the nine Bay Area counties. Cupertino's housing plan assigns 1,880 homes to lower-income households and has reported 82." |
| 1:05 to 1:35 | Methodology: data and label | "Our data is the state's Annual Progress Reports. We follow each approval for 730 days and ask if a permit was linked. We drop projects we have not watched long enough, and we never use permit information as an input, so the model cannot cheat." |
| 1:35 to 2:10 | Predict: change county and units | "This is our own logistic regression, trained on 2,944 projects. We tuned its regularisation on 2022 and tested on 2023. Enter a project and it gives a chance range, and the bars show why. More market-rate homes push the estimate up, and a larger share of lower-income homes pushes it down." |
| 2:10 to 2:40 | Predict: How good is it? panel | "On 2023 projects it never saw, the ranking score is 0.67 against 0.50 for guessing, and the error is lower than always guessing the average. Held-out Santa Clara County scores 0.83, mostly from telling small accessory units from big buildings. The score is modest, and we say why: the data is self-reported and 2023 has reporting lag." |
| 2:40 to 3:05 | Scenarios | "Scenarios lets a planner change a project and watch the estimate move. It is labelled hypothetical, because it shows association, not cause." |
| 3:05 to 3:30 | City brief, click Print | "Planners can print a one-page brief or download the numbers." |
| 3:30 to 3:50 | Methodology limits | "Limits: statewide training, not Bay-Area-only. Only three Cupertino events, so no Cupertino accuracy claim. Next we will compare other models and add local data." |
| 3:50 to 4:00 | Title card with names and repo link | "Code and run steps are in our GitHub README. Thank you." |

## Before you hit record
- [ ] No school name in slides, voice, browser tabs, bookmarks, desktop, or window titles
- [ ] Names shown on screen at the start and end
- [ ] Numbers match the evaluation report and the live app
- [ ] The AI chat is off (rule answers only), or say it is optional wording
- [ ] Reduced distractions: close notifications, hide other tabs
