# HousingGap AI

Entry to the Artificiathon, a Bay Area high school AI hackathon (**Advanced division**). Team: Sarthak Aggarwal, Rohin Pidathala, Roshan Challa. Problem: Bay Area cities approve affordable homes, but many never get a building permit. We estimate, for one approved project, the chance a permit is linked within 730 days, with explainable predictions, a Bay Area county view, a map, a scenario simulator and a printable city brief.

Challenge rules we follow: the model must be ours (trained here, not just loaded), it must sit in an interface people can use, and **no school name may appear anywhere in the submission**. The 40-point rubric and submission checklist are in `docs/judging-rubric.md`. The one-page report is `docs/submission/report.md` and the video script is `docs/submission/video-script.md`.

Status (2026-12-04): Phase 1 data work is done (GO in `HANDOFF.md`). A tabular model, a frontend and an in-app assistant run locally. **Nothing is deployed.** Agents and owners: `AGENTS.md`.

## What it does

- **Predict:** enter a project (county, unit type, lower-income / moderate / above-moderate homes, owner or rental, density bonus). A logistic regression running in your browser returns the chance a building permit is linked within 730 days, a range from 100 bootstrap refits, and the factors behind it.
- **Neighbors:** Cupertino against the other 15 places in Santa Clara County: lower-income homes reported vs target (cycles 5 and 6) and how concentrated each place's approvals are. Plain counts, no model (`ml/baseline/cupertino_peers.py`).
- **Dashboard, Methodology, Brief:** Observed Phase 1 figures. Every screen labels content Observed or Modeled.

## Prediction target (fixed before final metrics)

Unit: an entitlement event for a project with deed-restricted lower-income units (HCD APR Table A2).
Label: `stalled` = no building permit within 730 days of entitlement. In this data that means "no permit linked in self-reported records", not confirmed stalling.
Cohort: entitled 2018-01-01 to 2023-12-31. Projects whose window is not fully observed are excluded, never labelled negative.
Split: fit 2018-2021, choose regularisation on 2022, test 2023. Geographic holdout: Santa Clara County. Cupertino is a case study only (3 labelled events).
City-level shortfall is derived later by aggregating project-level probabilities against remaining RHNA.

## Results so far (from `reports/model_evaluation.json`)

| Check | Model | Baseline |
|---|---|---|
| 2023 test, ranking (AUC), 582 projects | 0.67 (95% range 0.62 to 0.72) | 0.50 always guessing the average |
| 2023 test, error (Brier) | 0.169 | 0.186 |
| Santa Clara holdout (AUC), 183 projects | 0.83 | 0.72 unit-type only |

The Santa Clara figure mostly reflects telling accessory units from large buildings; among 5+ unit projects it is 0.74. The 2023 cohort has a label-drift and reporting-lag caveat (78% no linked permit versus about 65% earlier). Splits are **not yet grouped by project or subdivision** (HANDOFF Phase 2 condition 1). No Cupertino-specific accuracy is claimed.

## Run it yourself (for judges)

Fastest path, no Python needed (the trained model and data snapshot are already in the repo):

```
cd frontend
npm install
npm run dev        # open http://localhost:5173
```

Then open the guided tour at `http://localhost:5173/?tour=1`. The app needs Node 20.19 or newer, runs fully in your browser and needs no account, server or API key. To rebuild the model and data from scratch, use the steps below.

## Reproduce

Windows uses `.venv/Scripts/python`; macOS and Linux use `.venv/bin/python`.

```
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/acquire.py        # pinned CKAN resources + data/raw/MANIFEST.json (sha256)
.venv/bin/python scripts/build_cohort.py   # data/processed/*.parquet, reports/cohort_build.json
.venv/bin/python scripts/validate.py       # reports/feasibility_metrics.json, linkage audit sample
.venv/bin/python -m pytest -q tests
.venv/bin/python ml/train.py               # needs scikit-learn; writes api/exports/model.json + reports/model_evaluation.json
.venv/bin/python ml/baseline/cupertino_peers.py  # no model; writes ml/baseline/cupertino_peers.json (Neighbors page)
```

Rerunning the data scripts rewrites `data/raw/MANIFEST.json` and `reports/cohort_build.json`; have Codex review those diffs before committing.

## Run the app

```
cd frontend
npm install
npm run dev        # syncs data into public/data, then starts Vite (port 5173)
npm test           # includes Python-vs-browser model parity
npm run build      # typecheck, production build, fixture check
```

`npm run sync-data` copies the Phase 1 snapshot, `model.json`, `model_evaluation.json` and a chunked document set (`corpus.json`) into `frontend/public/data/`. The site is static: no server and no API key. Local servers can be started from `.claude/launch.json`.

## Removed on 2026-12-04 (focus pass)

The chat assistant (rule answers, the in-browser Qwen model, voice input, Zillow and Redfin links), `ml/assistant/`, the Scenarios simulator and the Projects explorer and map (which waited on a `projects.json` export that never existed) were removed to focus the app on the stall model and the Cupertino-vs-neighbours comparison. They remain in git history before this branch.

## Agents and skills

Two agents share this repo with strict path ownership; read `AGENTS.md` for the table, the current to-do lists and the UI changes made so far. Handoffs: `HANDOFF.md` (evidence), `HANDOFF_CLAUDE.md`, `HANDOFF_CODEX.md`.

`skill-picker` is included for both Claude Code (`.claude/skills/skill-picker`) and Codex (`.agents/skills/skill-picker`). Type `/skill-picker <what you want to do>`; it recommends 3 to 6 installed skills and waits for your approval. Needs Node 18+; its scripts are read-only and make no network calls.

## Unfinished: checklist (found by walking the running app, 2026-12-04)

Owner in brackets: C = Claude Code, X = Codex.

Broken or wrong now
- [x] [C] Methodology Model tab now shows the real accuracy panel.
- [x] [C] Legend no longer says no model exists.
- [x] [C] AI wording can state a wrong fact (seen twice: "68.2% chance a permit is linked", "82 labelled events"). Rule answers are no longer reworded; `sane()` rejects links and the flipped-chance claim. Docs-only answers can still be wrong in ways a number check misses; the guard is a heuristic.
- [x] [C] "within 730 days" was read as 730 homes by the project parser. Fixed and tested.
- [x] [C] Assistant corpus no longer includes unverified Cupertino facts from HANDOFF.md (the 0.5B model quoted an address from it).
- [~] [C] AI replies take 27 to 56 s with 1.5B on this GPU (0.5B: 10 to 20 s but unfaithful). 45 s limit, "Thinking Ns" timer and rule-answer-only guard are done. Open: a faster faithful model, or streaming the reply so it feels faster; test on a second machine.
- [x] [C] Download progress no longer moves backwards (phases still not shown separately).
- [x] [C] Range shows "About 50%" when rounding collapses it (no test yet).
- [x] [C] Chat gaps: greeting, "what if 10 more homes" (re-scores the last project), "how do I use this".
- [x] [C] Brier baseline is 0.1865 in the data; README now says 0.186 like the app.

Half built
- [ ] [X] Projects page and Dashboard "Not available yet" panels (funnel, statewide list, map) wait on `api/exports/projects.json`, which does not exist. Export it (project-level rows with approximate areas only) or remove the panels.
- [x] [C] Scenarios: each project shows the model estimate (Santa Clara County) with a "Use the model estimate" button.
- [x] [C] What-if re-scoring, source cards (cited passages under AI answers), Cupertino tour (chip in chat), voice input (feature-detected; browser speech service may send audio to its provider), Zillow and Redfin links.
- [ ] [C] Fine-tune: `ml/assistant/sft.jsonl` has 3 seed rows; Colab QLoRA and Ragas not run.

Not verified
- [ ] Safari, Firefox, screen reader, mobile layout; full `npm run build` and tests after the latest UI edits by another session (uncommitted changes in 9 frontend files).
- [ ] [X] Splits grouped by project (HANDOFF Phase 2 condition 1); Cupertino facts; linkage recall gap.
- [ ] Deploy (static, no key needed): needs the user's go-ahead and the right Vercel account. `HANDOFF.md` is in the public corpus.

## Data

All from data.ca.gov, HCD APR (self-reported by jurisdictions, not audited by HCD). APR dataset licence listed as CC0; RHNA progress dataset listed as public domain. `data/raw` CSVs and `data/processed` are git-ignored; `acquire.py` rebuilds them.

## Known limits

- The label mixes real stalls with permits that were never reported or linked. A permit is not a completed home.
- Factors are associations in past reports, not causes. The model is not a permit decision tool.
- Cupertino has 3 labelled events, all one project (Vallco) for most of its lower-income RHNA.
- Several Cupertino facts in `HANDOFF.md` are still unverified; do not cite them in the app or pitch until opened.
