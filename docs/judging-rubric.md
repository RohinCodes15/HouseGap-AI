# Judging rubric mapping (OFFICIAL, from the challenge page)

Source: the challenge page on Devpost, copied by the team on 2026-12-04. Bay Area high school AI hackathon. We enter the **Advanced division**, team of three: Sarthak Aggarwal, Rohin Pidathala, Roshan Challa.

The page URL carries "2025" while this repo says "2026". Confirm the year with the organisers; nothing in the product depends on it.

Evidence rule: nothing in the "Evidence" column may be asserted in the video or report unless the artifact exists. Status values: Done, Partly, Needs work.

## What the challenge asks us to build
An AI model that helps solve a problem communities in the Bay Area face, integrated into an interface its target audience can use.

## What we must submit
1. **Expository video.** Explains the model and demonstrates how it works. Must include our names. Must NOT include school names.
2. **One-page report** (abstract style): problem, dataset, model(s), results.
3. **GitHub repo** with ALL the code. Judges must be able to run it. See "Run it yourself" in `README.md`.

Hard rule: no school name anywhere in submitted material (video, report, repo text, screenshots, commit messages, image metadata). Penalty is deductions or disqualification. Check before submitting (see checklist below).

## Criteria (40 points)

| # | Criterion | Pts | What judges ask | Our evidence | Where | Status |
|---|---|---|---|---|---|---|
| 1 | Impact | 10 | Does it solve a specific problem affecting people in the Bay Area? | Approved affordable homes that never reach a building permit; Bay Area county comparison; Cupertino and Santa Clara County case study; printable city brief for planners | Landing, Bay Area panel, `/brief`, `docs/submission/report.md` | Partly: the Bay Area view uses the state-trained model's county rates, not Bay-Area-only training |
| 2 | Originality | 5 | Is it relatively novel and unique? | Project-level 730-day "approved but no linked permit" estimate; three-way Observed / Modeled / Hypothetical labelling on every figure; permit linkage across tracking ID and parcel number | Methodology, Landing, `HANDOFF.md` originality scan (descriptive tools only found; private tools unverified) | Done, claim stays modest |
| 3 | Dataset and preprocessing | 5 | Is the dataset appropriate? | California HCD Annual Progress Reports (Table A2) and RHNA progress files, pinned by sha256; cohort 2018 to 2023; incomplete windows excluded, never labelled negative; leakage rules in `AGENTS.md`; linkage audit | `data/raw/MANIFEST.json`, `reports/cohort_build.json`, Methodology | Done |
| 4 | Model | 5 | Do we train and optimise our own model, not just load a pretrained one? | Our own logistic regression trained in `ml/train.py`: regularisation chosen on 2022, county prior with smoothing, 100-refit bootstrap for ranges; exported to JSON and scored in the browser with Python-vs-browser parity tests. No pretrained model is used in the app. | `ml/train.py`, `api/exports/model.json` | Done. Gap: no second model family compared (see report "Future work") |
| 5 | Metrics | 5 | Accurate metrics? Decent performance? If poor, why? How to improve? | Test on 2023 (AUC 0.67, Brier 0.169 vs 0.186 baseline); Santa Clara holdout (AUC 0.83, 0.74 among 5+ unit projects); calibration; reporting-lag sensitivity; honest explanation for modest AUC | `reports/model_evaluation.json`, Predict "How good is it?", Methodology, report | Done |
| 6 | Integration | 5 | Is the model in an interface people can use? | Working web app: Predict form with live estimate, contribution bars and range; Neighbors (Cupertino vs 15 Santa Clara County places); Dashboard; Bay Area county panel; city brief; guided tour. Runs in the browser with no server or key. | `frontend/` | Done |
| 7 | Video and report | 5 | Professional? Accurate? | Script and one-page report drafted from the evidence files | `docs/submission/video-script.md`, `docs/submission/report.md` | Needs work: record the video, final read-through |

## Submission checklist
- [ ] Video recorded, names shown, no school name spoken or shown
- [ ] One-page report final, names included, no school name
- [ ] GitHub repo public or shared with judges, README run steps tested on a clean machine
- [ ] Search the repo and the video for the school name (README, docs, app footer, commit author text, screenshots)
- [ ] Division confirmed as Advanced
- [ ] Every number in the video matches `reports/model_evaluation.json` and the data snapshot

## Where we could lose points, and the fix
- **Impact (10):** judges want a Bay Area problem. The app trains on all of California. Lead with the nine Bay Area counties and Cupertino in the video, and say plainly that the model is statewide.
- **Model (5):** "just loading a pretrained model" is discouraged. Say clearly that the permit model is ours, trained from scratch on public data. The chat assistant was removed on 2026-12-04, so the app contains no pretrained model.
- **Metrics (5):** AUC 0.67 is modest. The report explains why (self-reported data, label noise, reporting lag in 2023) and lists improvements. Do not oversell it.
- **Video and report (5):** professional means short, clear, no filler. Follow the script timings.

## Demo script
See `docs/submission/video-script.md` (target 3 to 4 minutes: problem, data, model, metrics, live demo, limits).
