# HANDOFF_CODEX: data, ML, backend and API track

Owner: Codex (exclusive for the paths listed in `AGENTS.md`). Authorship note: Claude Code wrote the first version of this file as a one-time exception during planning; from now on only Codex edits it. Codex must never create or modify any file under `frontend/**`, `docs/frontend-plan.md`, `docs/judging-rubric.md` or `HANDOFF_CLAUDE.md`.

Gate: `HANDOFF_CLAUDE.md` shows `READY FOR CODEX: YES` (Claude's planning task is complete), so C1-C6 may start now. C4 (API) should follow C1 and C3 because it serves their outputs. When an export or endpoint is usable, set the matching status here to `READY FOR CLAUDE`.

Read first: `HANDOFF.md` (Phase 1 evidence, leakage rules, the five Phase 2 conditions), `docs/frontend-plan.md` section 10 (proposed API requirements; non-binding), `reports/feasibility_metrics.json`.

| ID | Task | Output location | Needed by | Status |
|---|---|---|---|---|
| C1 | Observed static exports needing no model: jurisdictions with RHNA cycle 5 and 6 by income band; Cupertino and Santa Clara County pipeline funnel (entitled, linked within 730 days, no link, window open, n); observed project records with linkage tier and evidence, label status, geocode score, coarsened location for projects under 5 units; snapshot metadata with manifest hashes and licences. Every payload carries `as_of`, `snapshot_id`, `provenance: observed`. | `api/exports/*.json` | Frontend steps 1-3 | Partial (recovered 2026-12-04): `api/housing_data.py` serves the Cupertino evidence snapshot; no `api/exports/*.json` written; project funnel returns 503 |
| C2 | Confirm from the HCD data dictionary what the RHNA progress "UNITS" columns count (permits issued, completions, other) and publish it as `units_definition` in the export. | `api/exports/jurisdictions.json`, note in `HANDOFF_CODEX.md` | Landing and dashboard | Partial: `units_definition` field exists in `api/openapi.yaml`; the HCD data-dictionary confirmation itself is not verified here |
| C3 | Phase 2 model per `HANDOFF.md` conditions: project-level 730-day label, temporal split (train 2018-2021, validate 2022, test 2023), Santa Clara geographic holdout, project/subdivision-grouped splits, metrics per unit category and Los Angeles separate, baselines, calibration data, interval method, contribution method, similar-project retrieval, model card, leakage-safe feature list. No Cupertino-specific accuracy claim. | `ml/**`, `reports/**` | Predict, Scenarios, Methodology evaluation | BLOCKED, NO-GO (recovered components verified on synthetic data only; no model fitted; see Recovery audit) |
| C4 | Publish the API contract as `api/openapi.yaml` (considering the frontend proposal) and implement it or equivalent static exports: `/v1/meta`, `/v1/jurisdictions`, `/v1/jurisdictions/{slug}/pipeline`, `/v1/projects`, `/v1/projects/{id}`, `/v1/predict`, `/v1/scenario/project`, `/v1/scenario/pipeline`, `/v1/model/card`, `/v1/model/evaluation`, `/v1/model/limitations`, `/v1/audit`. Envelope `{ data, meta, error }`; stable error codes; every payload has `provenance`; modeled payloads carry `model_version`, interval and comparable-training-n. | `api/**` | All model screens | Contract delivered: `api/openapi.yaml` (16 operations) and `reports/api_contract.md`; observed-only backend `api/server.py`; model endpoints return 503 `model_unavailable` |
| C3b | Model delivery format: export a precomputed score, interval and contributions for every cohort project AND every open-window 2024-2025 entitlement (separate file; these are the live pipeline and carry no label); if the model is simple enough, also export a portable coefficient and calibration file the browser can evaluate so the profile editor and what-if work without a server. Include the training-set n and a comparable-training-n per estimate. | `api/exports/**`, `ml/**` | Predict, Scenarios | Not started (blocked by C3; `api/scenario_engine.py` exists but is disconnected from requests) |
| C6 | Record the linkage audit (strict 55/60, lenient 59/60, 4 undecidable, wide interval) and the Phase 1 threshold results as a machine-readable report; `reports/feasibility_metrics.json` currently has `min_linkage_precision_audit: null`. | `reports/linkage_audit.json` | Methodology | Not started: `reports/linkage_audit.json` does not exist; audit figures are prose in `HANDOFF.md` only |
| C5 | Housekeeping: remove the stale v1 file `data/processed/cohort_labelled.parquet` (superseded by `cohort_primary.parquet`); keep manifests current. | `data/**` | none | Not started: `data/processed/cohort_labelled.parquet` still present |

Constraints
- Never fabricate statistics, locations, metrics or predictions. If the model cannot beat simple baselines on the 2023 test year, publish that result as is; the UI will display it.
- Coordinates for projects under 5 units must be coarsened before export.
- Mismatches between the proposed API and what you build go in the "Contract notes" section below, not into frontend files.

Contract notes (Codex fills in)

## Recovery audit (2026-12-04, written by Claude Code at the user's explicit instruction; one-time exception to the ownership rule)

Codex ran with `~/HousingGap` read-only and staged its work under `/private/tmp/housinggap-*` (directories and `.tar.gz` bundles). Claude Code recovered those files into the repo. Nothing in the repo was overwritten (every recovered path was new; the 8 already-present files were byte-identical). Nothing was committed, pushed or deployed. No model was trained.

### Verification
- Overlay test in a scratch copy, then in the repo: `.venv/bin/python -m pytest -q tests` gives 72 passed (3 pre-existing cohort tests plus 69 recovered), with and without `PYTHONPATH`.
- Frontend untouched: typecheck clean, 91 Vitest tests pass.
- Duplicate staged files (`api/housing_data.py`, `api/scenario_engine.py`) were byte-identical across bundles.
- Not verified: `api/openapi.yaml` was not parsed or linted (PyYAML is not installed in `.venv`); the server was not started; `scripts/preprocess_cohort.py` was not re-run on real data by Claude Code (Codex reports a byte-identical replay in `reports/training_readiness.md`).

### Recovered files (repo paths)
- `scripts/preprocess_cohort.py`
- `ml/`: `dataset_splits.py`, `entitlement_features.py`, `model_baseline.py`, `model_random_forest.py`, `model_lightgbm.py`, `permit_calibration.py`, `permit_explanations.py`
- `api/`: `openapi.yaml`, `server.py`, `housing_data.py`, `scenario_engine.py`
- `tests/`: `test_preprocess_cohort.py`, `test_dataset_splits.py`, `test_entitlement_features.py`, `test_model_baseline.py`, `test_model_random_forest.py`, `test_model_lightgbm.py`, `test_permit_calibration.py`, `test_permit_explanations.py`, `test_housing_data.py`, `test_scenario_engine.py`, `test_backend_smoke.py`, `test_training_integration.py`
- `reports/`: `preprocessing.md`, `feature_engineering.md`, `dataset_splits.md`, `model_baseline.md`, `model_random_forest.md`, `model_lightgbm.md`, `calibration.md`, `explainability.md`, `explanation_fixture.json`, `scenario_engine.md`, `housing_data_api.md`, `api_contract.md`, `backend_integration.md`, `training_readiness.md`, `final_evaluation.md`, `final_evaluation.json`, `cupertino_evidence.md`, `cupertino_verified_facts.json`, `synthetic_split_example/` (synthetic only)

### Still outside the repo (not recovered, by choice)
- `/private/tmp/housinggap-preprocessing-run/` (`entitlement_candidates.parquet`, `row_dispositions.parquet`, `summary.json`): derived data, rebuildable with `scripts/preprocess_cohort.py data/raw/tablea2.csv <outdir>`; `data/**` is git-ignored.
- `/private/tmp/housinggap-{cohort-recount,linkage-check,negative-replay,temporal-replay}.py`, `housinggap-negative-results.txt`, `housinggap-split-fixture.parquet`, `housinggap-split-fixture-receipt.json`: audit scratch, not part of the pipeline.
- Evidence path in `reports/backend_integration.md` is `/tmp/cupertino-evidence/cupertino_verified_facts.json`; the repo copy is `reports/cupertino_verified_facts.json`.

### Verified status by component
| Component | Status | Evidence |
|---|---|---|
| Preprocessing (candidate entitlement rows) | Built; real run gives 2,931 retained candidates, all labels `pending_linkage_remediation` | `reports/training_readiness.md` |
| Feature engineering | Built; synthetic-verified only | `reports/feature_engineering.md` |
| Dataset splits | Built; synthetic membership only; no real final membership manifest | `reports/dataset_splits.md` |
| Baselines, random forest, LightGBM | Code and tests only; NO-GO, nothing fitted | `reports/model_*.md` |
| Calibration | Code and tests only; NO-GO, no threshold | `reports/calibration.md` |
| Explainability | Synthetic fixture only | `reports/explainability.md` |
| Evaluation | NO-GO, no holdout opened, all outcome fields null | `reports/final_evaluation.json` |
| API contract | Delivered: 16 operations, envelope `{data, meta, error}` | `api/openapi.yaml`, `reports/api_contract.md` |
| Backend | Observed-only local server; model endpoints return 503 `model_unavailable`; project funnel 503 `snapshot_unavailable` | `reports/backend_integration.md` |

### Prioritized missing deliverables
1. Canonical permit linkage: adjudicated entitlement-to-permit assignment, reviewed project/subdivision groups, release-bound canonical event ledger and final split membership manifest (blocks everything below). Source: `reports/training_readiness.md`.
2. Environment: `scikit-learn` and `lightgbm` (and PyYAML for contract checks) are absent from `.venv` and `requirements.txt`; models cannot be fitted until added.
3. C3 model: fit baseline, RF, LightGBM on the approved development release; select; record validation results.
4. Calibration and frozen inference artifact (threshold, class orientation, feature state).
5. Final evaluation on the 2023 temporal and Santa Clara panels with group-bootstrap intervals and baselines.
6. C3b portable scores, intervals, contributions per cohort project and per open-window 2024-2025 entitlement, with comparable-training-n.
7. C1 static exports under `api/exports/*.json` (jurisdictions, funnel, coarsened project records, snapshot metadata). Currently none exist.
8. C2: confirm the RHNA "UNITS" definition from the HCD data dictionary and publish the value.
9. C6: `reports/linkage_audit.json` (strict 55/60, lenient 59/60, 4 undecidable); fill `min_linkage_precision_audit` in `reports/feasibility_metrics.json`.
10. C5: remove `data/processed/cohort_labelled.parquet`.
11. Add a `.gitignore` entry for `.playwright-mcp/` (Codex-owned file).

### Blockers
- No approved adjudicated cohort, so no honest model exists. Do not mark C3, C3b or any model endpoint READY FOR CLAUDE until item 1 is done.
- Gate status for Claude: no item is READY FOR CLAUDE. The contract (`api/openapi.yaml`) is usable for schema work only.

### Contract notes
- Contract is complete on paper; the frontend has not been adapted to it yet (see `HANDOFF_CLAUDE.md` Recovery update).

## Provisional training release (2026-12-04, written by Claude Code under the user's override)

A user-authorized provisional release now exists at `data/processed/training_v0_provisional/` (git-ignored). The exact commands, the class counts and the rules for using it are in `HANDOFF_CLAUDE.md`, "Task 9". It is not an approved release: labels are unadjudicated, the data-quality gate is still NO-GO, and every result must be labeled provisional. `requirements.txt` now lists scikit-learn, lightgbm and joblib. Do not open the 2023 or Santa Clara holdouts.
