# HANDOFF_CODEX: data, ML, backend and API track

Owner: Codex (exclusive for the paths listed in `AGENTS.md`). Authorship note: Claude Code wrote the first version of this file as a one-time exception during planning; from now on only Codex edits it. Codex must never create or modify any file under `frontend/**`, `docs/frontend-plan.md`, `docs/judging-rubric.md` or `HANDOFF_CLAUDE.md`.

Gate: `HANDOFF_CLAUDE.md` shows `READY FOR CODEX: YES` (Claude's planning task is complete), so C1-C6 may start now. C4 (API) should follow C1 and C3 because it serves their outputs. When an export or endpoint is usable, set the matching status here to `READY FOR CLAUDE`.

Read first: `HANDOFF.md` (Phase 1 evidence, leakage rules, the five Phase 2 conditions), `docs/frontend-plan.md` section 10 (proposed API requirements; non-binding), `reports/feasibility_metrics.json`.

| ID | Task | Output location | Needed by | Status |
|---|---|---|---|---|
| C1 | Observed static exports needing no model: jurisdictions with RHNA cycle 5 and 6 by income band; Cupertino and Santa Clara County pipeline funnel (entitled, linked within 730 days, no link, window open, n); observed project records with linkage tier and evidence, label status, geocode score, coarsened location for projects under 5 units; snapshot metadata with manifest hashes and licences. Every payload carries `as_of`, `snapshot_id`, `provenance: observed`. | `api/exports/*.json` | Frontend steps 1-3 | Not started |
| C2 | Confirm from the HCD data dictionary what the RHNA progress "UNITS" columns count (permits issued, completions, other) and publish it as `units_definition` in the export. | `api/exports/jurisdictions.json`, note in `HANDOFF_CODEX.md` | Landing and dashboard | Not started |
| C3 | Phase 2 model per `HANDOFF.md` conditions: project-level 730-day label, temporal split (train 2018-2021, validate 2022, test 2023), Santa Clara geographic holdout, project/subdivision-grouped splits, metrics per unit category and Los Angeles separate, baselines, calibration data, interval method, contribution method, similar-project retrieval, model card, leakage-safe feature list. No Cupertino-specific accuracy claim. | `ml/**`, `reports/**` | Predict, Scenarios, Methodology evaluation | Not started |
| C4 | Publish the API contract as `api/openapi.yaml` (considering the frontend proposal) and implement it or equivalent static exports: `/v1/meta`, `/v1/jurisdictions`, `/v1/jurisdictions/{slug}/pipeline`, `/v1/projects`, `/v1/projects/{id}`, `/v1/predict`, `/v1/scenario/project`, `/v1/scenario/pipeline`, `/v1/model/card`, `/v1/model/evaluation`, `/v1/model/limitations`, `/v1/audit`. Envelope `{ data, meta, error }`; stable error codes; every payload has `provenance`; modeled payloads carry `model_version`, interval and comparable-training-n. | `api/**` | All model screens | Not started |
| C3b | Model delivery format: export a precomputed score, interval and contributions for every cohort project AND every open-window 2024-2025 entitlement (separate file; these are the live pipeline and carry no label); if the model is simple enough, also export a portable coefficient and calibration file the browser can evaluate so the profile editor and what-if work without a server. Include the training-set n and a comparable-training-n per estimate. | `api/exports/**`, `ml/**` | Predict, Scenarios | Not started |
| C6 | Record the linkage audit (strict 55/60, lenient 59/60, 4 undecidable, wide interval) and the Phase 1 threshold results as a machine-readable report; `reports/feasibility_metrics.json` currently has `min_linkage_precision_audit: null`. | `reports/linkage_audit.json` | Methodology | Not started |
| C5 | Housekeeping: remove the stale v1 file `data/processed/cohort_labelled.parquet` (superseded by `cohort_primary.parquet`); keep manifests current. | `data/**` | none | Not started |

Constraints
- Never fabricate statistics, locations, metrics or predictions. If the model cannot beat simple baselines on the 2023 test year, publish that result as is; the UI will display it.
- Coordinates for projects under 5 units must be coarsened before export.
- Mismatches between the proposed API and what you build go in the "Contract notes" section below, not into frontend files.

Contract notes (Codex fills in)
