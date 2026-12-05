# HousingGap AI

Artificiathon 2026 entry. Goal: flag where Cupertino's affordable (lower-income) housing pipeline is likely to fall short of its RHNA targets, with explainable predictions, a map and a scenario simulator.

Status (2026-12-04): Phase 1 data work is done (GO in `HANDOFF.md`). A tabular model, a frontend and an in-app assistant run locally. **Nothing is deployed.** Agents and owners: `AGENTS.md`.

## What it does

- **Predict:** enter a project (county, unit type, lower-income / moderate / above-moderate homes, owner or rental, density bonus). A logistic regression running in your browser returns the chance a building permit is linked within 730 days, a range from 100 bootstrap refits, and the factors behind it.
- **Ask the model:** a chat on the Predict page. Rule-based answers always work (project scores, accuracy, factors, limits, Cupertino). An optional small AI model (Qwen 2.5 1.5B, about 1 GB, runs on your own GPU through WebGPU) can reword answers and answer from the project documents. Replies with numbers it was not given are dropped. Nothing leaves your browser.
- **Dashboard, Explorer, Scenarios, Methodology:** Observed Phase 1 figures and a Hypothetical pipeline simulator. Every screen labels content Observed, Modeled or Hypothetical.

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

## Reproduce

Windows uses `.venv/Scripts/python`; macOS and Linux use `.venv/bin/python`.

```
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/acquire.py        # pinned CKAN resources + data/raw/MANIFEST.json (sha256)
.venv/bin/python scripts/build_cohort.py   # data/processed/*.parquet, reports/cohort_build.json
.venv/bin/python scripts/validate.py       # reports/feasibility_metrics.json, linkage audit sample
.venv/bin/python -m pytest -q tests
.venv/bin/python ml/train.py               # needs scikit-learn; writes api/exports/model.json + reports/model_evaluation.json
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

## Assistant (optional AI wording)

- Rules first: project numbers always come from the in-browser model.
- The AI button downloads the model files once from a public CDN and the browser caches them. It needs WebGPU; otherwise the chat stays rule-based. Real model answers have not been verified end to end (the download did not finish on the test network).
- `ml/assistant/` holds the experiments: hybrid retrieval (dense + BM25, rerank) measured at hit@5 7 of 8 questions, a QLoRA fine-tune script and a Ragas script (neither run). See `ml/assistant/README.md`.

## Agents and skills

Two agents share this repo with strict path ownership; read `AGENTS.md` for the table, the current to-do lists and the UI changes made so far. Handoffs: `HANDOFF.md` (evidence), `HANDOFF_CLAUDE.md`, `HANDOFF_CODEX.md`.

`skill-picker` is included for both Claude Code (`.claude/skills/skill-picker`) and Codex (`.agents/skills/skill-picker`). Type `/skill-picker <what you want to do>`; it recommends 3 to 6 installed skills and waits for your approval. Needs Node 18+; its scripts are read-only and make no network calls.

## Unfinished: checklist (found by walking the running app, 2026-12-04)

Owner in brackets: C = Claude Code, X = Codex.

Broken or wrong now
- [x] [C] Methodology Model tab now shows the real accuracy panel.
- [x] [C] Legend no longer says no model exists.
- [~] [C] AI wording can invert a fact. Prompt now forbids flipping and arithmetic; NOT re-verified in the browser, no meaning check in code. Asked "what share had no permit within 730 days", the AI said 68.2% is the chance a permit IS linked (68.2% is the no-permit share). `grounded()` checks numbers only, not meaning. Add a meaning check (or let the AI reword only rule answers) and add a test.
- [~] [C] AI replies take about 50 s on an AMD RDNA2 GPU. Added a 45 s limit that keeps the rule answer; 0.5B model and elapsed-time display still to do.
- [x] [C] Download progress no longer moves backwards (phases still not shown separately).
- [x] [C] Range shows "About 50%" when rounding collapses it (no test yet).
- [ ] [C] Chat gaps: "hello" and "what if 10 more homes" get the canned fallback; "how do I use this" returns the factor list.
- [x] [C] Brier baseline is 0.1865 in the data; README now says 0.186 like the app.

Half built
- [ ] [X] Projects page and Dashboard "Not available yet" panels (funnel, statewide list, map) wait on `api/exports/projects.json`, which does not exist. Export it (project-level rows with approximate areas only) or remove the panels.
- [ ] [C] Scenarios page uses statewide rates, not the new model. Let a scenario project take its chance from the model.
- [ ] [C] What-if re-scoring, source cards, Cupertino tour, voice input (chosen bot features).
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
