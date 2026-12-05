# HousingGap AI: agent instructions

Phase 1 (data and feasibility) is complete: GO recorded in HANDOFF.md. Phase 2 is under way: a tabular model, a frontend and an in-app assistant exist and run, nothing is deployed. Design is in docs/frontend-plan.md. Read this file, then `HANDOFF.md` (evidence), then your own handoff file.

Challenge (official rubric: `docs/judging-rubric.md`): Bay Area high school AI hackathon, Advanced division, team Sarthak Aggarwal, Rohin Pidathala, Roshan Challa. Scored out of 40: Impact 10, Originality 5, Dataset and preprocessing 5, Model 5, Metrics 5, Integration 5, Video and report 5. Submission is a video, a one-page report and a runnable GitHub repo.

Rules
- **Never write a school name anywhere** (code, docs, app, commits, screenshots, video). Disqualification risk.
- The permit model must stay our own trained model. A pretrained model may only word answers (the optional chat) and must be described that way.
- Lead with the Bay Area (nine counties, Cupertino) and call the training data statewide. Never imply a Bay-Area-only model.
- Never fabricate data, metrics, predictions or citations. Every number in docs comes from a script in `scripts/` or `ml/`, or a source URL that was actually opened.
- No commits, pushes or deployments unless the user asks.
- The target definition and GO/NO-GO thresholds live in `scripts/common.py`. Do not change them after seeing results without recording the change and reason in HANDOFF.md.
- Features may come only from the entitlement-year row. Never use `BP_*`, `CO_*`, `NO_BUILDING_PERMITS`, `NOTES` or tracking-id text (they leak the label).
- Permits are linked across years by APN or tracking id, not by tracking id alone (ids change by stage).
- Non-deed-restricted lower-income units (mostly ADUs, imputed affordability) stay out of the target.
- Cupertino has too few labelled events to be a test set; evaluate on temporal and geographic holdouts.
- Say "no permit linked within 730 days in self-reported data". Never say "confirmed stalled".

Commands: see README.md. Python 3.15 venv in `.venv` (git-ignored). On Windows use `.venv/Scripts/python`, elsewhere `.venv/bin/python`.

## File ownership (strict)

Each file path has one owner. Never edit a file you do not own; request changes through the handoff files. Updated 2026-12-04 at the user's direction: the in-app model and assistant moved to Claude Code.

| Owner | Paths |
|---|---|
| Claude Code: frontend, design, in-app model and assistant | `frontend/**`, `docs/frontend-plan.md`, `docs/judging-rubric.md`, `HANDOFF_CLAUDE.md`, `ml/train.py`, `ml/assistant/**`, `api/exports/model.json`, `reports/model_evaluation.json` (both are outputs of `ml/train.py`), `.claude/skills/**`, `.agents/skills/**` |
| Codex: data, pipeline, backend, API | `scripts/**`, `tests/**`, `api/**` except `api/exports/model.json`, `data/**`, `reports/**` except `reports/model_evaluation.json`, `requirements.txt`, `HANDOFF.md`, `HANDOFF_CODEX.md` |
| Shared docs | `README.md`, `AGENTS.md`, `CLAUDE.md`, `.gitignore`: any agent may edit. Edit only your own sections and note the change in your own handoff file. |

Rules
1. Codex must never create or modify any file under `frontend/**` or any other Claude-owned path.
2. Claude Code must never modify `scripts/**`, `tests/**` or other Codex-owned paths, and must not change the cohort, target or labels. Claude Code may train the tabular model in `ml/train.py` (it reads Codex's `data/processed/` cohort read-only). Reruns of Codex scripts rewrite `data/raw/MANIFEST.json` and `reports/cohort_build.json`: do not commit those diffs without Codex's review.
3. The API contract is proposed in `docs/frontend-plan.md` section 10 (Claude) and finalised by Codex in `api/openapi.yaml`. After Codex publishes it, the frontend consumes it read-only; mismatches are reported in `HANDOFF_CLAUDE.md`, not patched in `api/`.
4. Sequencing: Codex marks `READY FOR CLAUDE` in `HANDOFF_CODEX.md` when an export or endpoint is usable. Claude marks `READY FOR CODEX` in `HANDOFF_CLAUDE.md`. Claude may build against watermarked `FIXTURE - not data` files meanwhile. Only Codex edits `HANDOFF_CODEX.md`.
5. Truthfulness: no fabricated statistics, locations, metrics or predictions in any file. UI fixtures must be named `FIXTURE - not data` and excluded from production builds.
6. No commits, pushes or deployments unless the user asks.
7. Run the training pipeline in order: `scripts/` then `ml/train.py`. Generated JSON the app reads (`api/exports/model.json`, `reports/model_evaluation.json`) is copied into `frontend/public/data/` by `npm run sync-data`; never hand-edit it.

## Skills

`skill-picker` is installed for both tools: `.claude/skills/skill-picker` (Claude Code) and `.agents/skills/skill-picker` (Codex and other agents). It is manual-only. Type `/skill-picker <what you want to do>`. It scans the installed skills and this project, recommends 3 to 6 skills, and waits for your approval before using any. Its two scripts are read-only, use Node built-ins and make no network calls. Run `node .claude/skills/skill-picker/scripts/project-scan.mjs .` to see what it detects.

## What exists now

| Part | Where | State |
|---|---|---|
| Cohort and linkage | `scripts/`, `data/processed/` | Done (Codex). 3,301 events, 2,944 primary, 68.2% no linked permit. |
| Tabular model | `ml/train.py` | Done. Logistic regression, county prior, 100-refit bootstrap. 2023 AUC 0.67; Santa Clara holdout AUC 0.83 (mostly ADU vs large building). |
| In-browser scoring | `frontend/src/lib/model.ts` | Done. Matches Python on 25 real rows. |
| Predict page | `frontend/src/features/Predict.tsx`, `predict/Chat.tsx` | Done: calculator, interval, factor bars, accuracy panel, chat. |
| Rule-based chat | `frontend/src/lib/chat.ts` | Done. Always on, no model download. |
| Optional AI wording | `frontend/src/lib/llm.ts` | Tested on one GPU (2026-12-04): works, 27 to 56 s per reply with 1.5B; only answers questions no rule covers. 0.5B is faster but unfaithful. See README "Assistant". |
| RAG experiments | `ml/assistant/` | Retrieval measured (hit@5 7 of 8). Fine-tune and Ragas written, not run. |
| Deploy | none | Not deployed. Vercel account question is open (see to-do). |

## UI changes made this phase (Claude Code)

- Predict page rewritten: calculator form, chance range from bootstrap refits, factor bars, accuracy panel, loading and unavailable states.
- Chat panel on Predict: rule-based answers, suggestion chips, accessible log, an opt-in "Turn on AI wording" button (about 1 GB, runs in the browser via WebGPU, falls back to rules if unsupported, rejected or slower than 45 s). Rule answers are never reworded.
- Landing status now reads "Runs in your browser"; the pipeline scenario text points to Predict.
- `npm run sync-data` now also copies `model.json` and `model_evaluation.json` and builds `public/data/corpus.json` for the assistant.
- Commit `4f0b04d` (hero entrance, count-up stats, sliding nav indicator, press feedback) came from another session and also contains the Landing wording change above. Design work from that session (Skyline hero, tokens, app.css, page copy) was committed by that session in 83076d5 (2026-12-04); design hook findings on `app.css` (side-tab borders) are unreviewed.

## To do

Claude Code (frontend, model, assistant):
1. What-if re-scoring in chat ("what if 10 more homes"): re-run the model with changed inputs, show old and new range.
2. Source cards: each `[S#]` citation opens the exact corpus passage used.
3. Cupertino tour: a 60-second guided mode (Vallco, the 3 events, the RHNA gap). Use only verified Cupertino facts.
4. Voice input with the browser's speech recognition (feature-detect, never required).
5. Make the in-browser model lighter: try Qwen 2.5 0.5B as default, show real download progress on slow links, test the full flow on a fast connection and record real answers.
6. Re-run the production build and a real-browser check of Predict and Chat; screen reader, Safari and Firefox are untested.
7. Fine-tune data: a few hundred reviewed examples in `ml/assistant/sft.jsonl`, then the Colab QLoRA run. The 3 seed rows are only a schema demo. Run Ragas faithfulness once a judge model is available.
8. Deploy: needs the user's go-ahead and the right Vercel account (the connected one is not the user's). The static site needs no server and no API key. `HANDOFF.md` is in the public corpus; decide whether to publish it.

Codex (data, pipeline, backend):
1. Review and either commit or revert the rewritten `data/raw/MANIFEST.json` and `reports/cohort_build.json`.
2. HANDOFF Phase 2 condition 1 is NOT done: splits are not grouped by project or subdivision. Add grouped splits to the cohort and report per unit category and Los Angeles separately.
3. Verify the unverified Cupertino facts listed in HANDOFF.md (open the sources) so the assistant and tour may cite them. Parse the Cupertino housing element PDF.
4. Publish `api/openapi.yaml` and `reports/api_contract.md` if a backend is still wanted; the app currently needs only static JSON.
5. Check the linkage recall gap (about 6% of stalled labels) flagged in the audit.

Checklist from the live-app walkthrough (2026-12-04). Full list with owners is in README.md "Unfinished". Tick items there when done.
- Claude: done in 2026-12-04 pass: stale no-model text, AI guard (`sane()`), reply limit and timer, what-if, source cards, Cupertino tour, voice, Zillow and Redfin links, Scenarios model estimate, phone-width overflow (`.grid`, `.panel`, `.chat-log`). Still open: 0.5B model trial, SFT data and Colab run, Safari, Firefox and screen-reader checks.
- Codex: `api/exports/projects.json` is missing, so the Projects map, list and funnel stay "not available".

Both:
- Keep README.md and this file current. Record work in your own handoff file.
- Use `/skill-picker` before picking skills for a new task.
