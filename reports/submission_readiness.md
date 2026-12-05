# Submission readiness audit (2026-12-04)

## Decision: CONDITIONAL GO

Submit once the three blockers below are cleared. All three are packaging or disclosure steps; none needs retraining or new analysis. The work is honest and runs, but it is a provisional research prototype, and the submission must be presented that way.

Limits of this audit: written by the same agent (Claude Code) that built the frontend, the in-app model and the submission materials, so it is not independent. No second reviewer was run. The real Artificiathon rubric was never supplied (`docs/judging-rubric.md` marks its 10 x 4 points as assumed), so no point score is given; criteria below use the assumed list and a qualitative rating. Nothing was retrained, committed, pushed or deployed. Only this file was written.

## Submission-blocking issues

| # | Issue | Evidence | Fix |
|---|---|---|---|
| B1 | Root `README.md` contradicts the product. | It still lists "Unfinished" items for the removed chat, Scenarios and Projects map, and says Predict has a chat; `AGENTS.md` "What exists now" also lists chat and rule-based chat as Done. The README "Removed on 2026-12-04" section says they were removed. | Replace the README body with `submission/README_for_github.md` (shared file; edit own sections and note it in `HANDOFF_CLAUDE.md`). Trim the stale `AGENTS.md` rows. |
| B2 | Nothing is published or recorded. | `git status`: 13 uncommitted paths (11 modified, `frontend/src/features/predict.test.tsx` and `submission/` untracked); HEAD `7f2e8f3`; no deployment (`AGENTS.md`: "Deploy: none"); no video exists, only `submission/demo_script.md`. | User commits and pushes, makes the repo public, decides on a deploy, records the video from the script. These are the user's actions. |
| B3 | Provisional status must be stated wherever the model appears. | `reports/final_evaluation.md`: "NO-GO. Final evaluation did not run"; `reports/training_readiness.md`: all 2,931 real candidate labels `pending_linkage_remediation`; `data/processed/training_v0_provisional/release_receipt.json`: `approved: false`; backend `/v1/predict` and `/v1/model/card` return 503. The in-app model (`ml/train.py`) trains on unadjudicated linkage-v2 labels (`stalled_hi`, audited 55/60 strict). | Already stated in `submission/technical_report.md`, `devpost.md` and `README_for_github.md`. Keep it in the pitch; never call the model validated or approved. |

## Verified (commands run from repo root, 2026-12-04)

| Check | Result |
|---|---|
| `.venv/bin/python -m pytest -q tests` | 107 passed, 0 failed |
| Frontend `npx tsc --noEmit`, `npm run lint` | clean |
| `npx vitest run` | 7 files, 50 tests passed (includes Python-vs-browser model parity, calibration panel test) |
| `npm run build` | passes; `check-dist: no fixture marker in dist` |
| Synced data | `api/exports/model.json` and `reports/model_evaluation.json` are byte-identical to `frontend/public/data/` copies |
| Cohort | `data/processed/cohort_primary.parquet`: 2,944 rows, stalled share 0.6821; matches `reports/cohort_build.json` (3,301 events, 2,944 primary) and `HANDOFF.md` |
| Model file | `api/exports/model.json`: 13 features, 100 bootstrap refits, 46 counties, `training_n` 2,944, `test_2023_auc` 0.6744 equal to `reports/model_evaluation.json` |
| Metrics in the materials | every figure in `submission/*` re-checked against `reports/model_evaluation.json`: 2023 AUC 0.6744 (0.62 to 0.7248), Brier 0.1686 vs 0.1865, Santa Clara AUC 0.8326 (0.7784 to 0.888) vs 0.7245, 5+ 0.7421 (n=136), ADU 0.5833 (n=40), calibration 31% predicted vs 22% observed |
| Cupertino figures | `ml/baseline/cupertino_peers.json`: rank 13 of 16, 82 of 1,880, Vallco 1,201 of 1,205 approved lower-income homes, 3 labelled projects |
| Claims | no "83% accuracy", no Cupertino accuracy claim, no "confirmed stalled", no completed-home claim found in `submission/*`; the Haiku copy audit earlier found no removed-feature text in `frontend/src` |
| Licence and secrets | `LICENSE` (MIT) present; no tracked env, key or credential file among 201 tracked files; pattern scan for AWS, `sk-`, `ghp_`, private-key markers found nothing |
| API startup | `python -m api.server --evidence reports/cupertino_verified_facts.json`: `/v1/health/ready`, `/v1/meta`, `/v1/facts`, `/v1/projects` return 200; `/v1/model/card` 503 (see B3) |

## Rubric view (assumed criteria; rating, not points)

| Criterion | Rating | Evidence and gap |
|---|---|---|
| Problem relevance, civic impact | Strong | Neighbors page, RHNA progress, Cupertino case; no city-level shortfall forecast is built |
| Originality | Adequate | 730-day attrition framing, provenance labels; originality scan in `HANDOFF.md` is partly unverified |
| Technical quality | Strong | 107 + 50 tests, lint, typecheck, build gate |
| ML quality and soundness | Adequate | Temporal and Santa Clara holdouts, baselines, bootstrap range, calibration shown; weak spots: 2023 AUC 0.67, miscalibrated, splits not grouped by project, unadjudicated labels. The model is a standard logistic regression with custom features and a county prior, not a novel architecture: do not call it a novel or deep model |
| Data rigor and honesty | Strong | label definition, 91.7% strict linkage audit (60 pairs), drift and lag caveats, calibration disclosed |
| Explainability | Adequate | per-factor contribution bars and range in the app; the backend `explanations` endpoint is 503 |
| UX and design | Adequate | five routes plus brief and tour render at 1440 and 390 px with no overflow or console errors; Safari, Firefox, screen reader, Lighthouse untested |
| Functionality and completeness | Adequate | Dashboard, Neighbors, Predict, Methodology, Brief work; the explorer, scenario simulator and project map were removed and `api/exports/projects.json` does not exist |
| Accessibility and ethics | Adequate | contrast tests, axe checks, non-colour provenance shapes, guardrail text; manual screen-reader testing not done |
| Feasibility and presentation | Adequate | static build, no server or key; not deployed, video not recorded |

## Reproducibility finding (not blocking, disclose if asked)

The raw CSVs in `data/raw/` do not match the committed `data/raw/MANIFEST.json`. Local files date from 2026-12-03 (`tablea2.csv` sha256 starts `a9c491fc`, the hash `reports/training_readiness.md` and `reports/preprocessing.md` cite); the manifest records a later download (`retrieved_utc` 2026-12-04T19:57:58Z, `tablea2.csv` starts `873ab447`). The two docx data dictionaries match. Cohort counts (3,301 and 2,944) are stated identically in both, but a fresh `scripts/acquire.py` pulls live data.ca.gov files that can differ from either set, so exact byte reproducibility of the model is not guaranteed. Codex should record which download `cohort_primary.parquet` and `ml/train.py` used. I did not rerun `ml/train.py` (no retraining), so the reported metrics were verified against the committed report and model file, not re-derived.

## Optional improvements

1. Reconcile the manifest and local raw files (above).
2. Trim stale rows in `AGENTS.md` (chat, Scenarios) and `docs/judging-rubric.md` ("Planned" statuses, six screens).
3. Group splits by project or subdivision and rerun `ml/train.py` (HANDOFF Phase 2 condition 1); the reported figures may be optimistic.
4. Pitch wording: "about two thirds of approved affordable projects have no permit linked" is true of the 2,944-project cohort (68.2%), not of all California projects; say "in our cohort".
5. Cross-browser, screen-reader and Lighthouse checks; print layout of `/brief`.
6. Confirm font licences (Newsreader, IBM Plex Sans/Mono are self-hosted; assumed OFL, not checked here).
7. Verify remaining Cupertino housing-element facts before any are cited (none are used now).
8. Reconcile `reports/model_evaluation.json` with Codex's `final_evaluation.json` once that evaluation runs.
