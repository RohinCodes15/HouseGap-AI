# Demo video script (2:30)

Record the running app (`cd frontend && npm run dev`, port 5173). Say only what is on screen. Numbers below come from `reports/model_evaluation.json` and the app.

| Time | Screen | Voice-over |
|---|---|---|
| 0:00 to 0:20 | Landing, hero "Approved is not built" | "Cities approve housing years before anyone pulls a building permit. In California's own reports, about two thirds of approved affordable projects have no permit linked within two years. Not confirmed stalled: no permit linked in self-reported data." |
| 0:20 to 0:50 | Neighbors | "Cupertino next to the other fifteen places in Santa Clara County. These are plain counts from public records, no model. Cupertino ranks 13th of 16 on lower-income homes reported this cycle, 82 of 1,880, and 1,201 of its 1,205 approved lower-income homes sit in one project, Vallco." |
| 0:50 to 1:35 | Predict: enter a large rental project, then tick density bonus | "Describe an approved project. The model returns the chance a permit is linked within 730 days, a range from a hundred refits, and the factors behind it. Tick density bonus and the range moves. It runs in the browser with no server." |
| 1:35 to 2:10 | Methodology, Model tab: accuracy panel and calibration table | "We tested on years and places the model never saw. 2023: ranking score 0.67. Santa Clara, trained without it: 0.83. That is a ranking score, not 83% accuracy. Inside Santa Clara, large projects score 0.74 and accessory units 0.58. On 2023 the model was too optimistic in every group, and Cupertino has only three labelled events, so we claim no Cupertino accuracy." |
| 2:10 to 2:30 | Brief (or Limitations tab) | "The label includes permits never reported or linked, a permit is not a built home, and this is not a permit decision tool. Next: grouped splits, adjudicated labels, and a city-level view against the housing target." |

Before recording: check the Cupertino rank and share numbers on the Neighbors page and read them aloud exactly as shown. Do not mention the chat assistant, scenario simulator or project map; they were removed.
