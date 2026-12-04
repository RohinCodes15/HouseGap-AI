# HousingGap AI: agent instructions

Phase 1 (data and feasibility) is complete: GO recorded in HANDOFF.md. Frontend planning is recorded in docs/frontend-plan.md; frontend implementation and ML/backend implementation are separate, owned tracks (see file ownership).

Rules
- Never fabricate data, metrics, predictions or citations. Every number in docs comes from a script in `scripts/` or a source URL that was actually opened.
- No commits, pushes or deployments unless the user asks.
- The target definition and GO/NO-GO thresholds live in `scripts/common.py`. Do not change them after seeing results without recording the change and reason in HANDOFF.md.
- Features may come only from the entitlement-year row. Never use `BP_*`, `CO_*`, `NO_BUILDING_PERMITS`, `NOTES` or tracking-id text (they leak the label).
- Permits are linked across years by APN or tracking id, not by tracking id alone (ids change by stage).
- Non-deed-restricted lower-income units (mostly ADUs, imputed affordability) stay out of the target.
- Cupertino has too few labelled events to be a test set; evaluate on temporal and geographic holdouts.

Commands: see README.md. Python 3.15 venv in `.venv` (git-ignored).

## File ownership (strict)

Two agents work in this repo. Each file path has exactly one owner. Never edit a file you do not own; request changes through the handoff files.

| Owner | Paths |
|---|---|
| Claude Code (frontend and design, exclusive) | `frontend/**`, `docs/frontend-plan.md`, `docs/judging-rubric.md`, `HANDOFF_CLAUDE.md`, design assets under `frontend/public/**` |
| Codex (data, ML, backend, API) | `scripts/**`, `tests/**`, `ml/**`, `api/**`, `data/**`, `reports/**`, `requirements.txt`, `HANDOFF.md`, `HANDOFF_CODEX.md` |
| Single owner per shared file | `CLAUDE.md` and the ownership/frontend sections of `AGENTS.md`: Claude Code. Data/ML/backend sections of `AGENTS.md`, `README.md`, `.gitignore`: Codex. Each agent edits only its own sections and notes the change in its own handoff file. |

Rules
1. Codex must never create or modify any file under `frontend/**` or any Claude-owned path.
2. Claude Code must never modify `scripts/**`, `ml/**`, `api/**`, `data/**`, `reports/**`, `tests/**` or the existing ML pipeline, and must never train models.
3. The API contract is proposed in `docs/frontend-plan.md` section 10 (Claude) and finalised by Codex in `api/openapi.yaml`. After Codex publishes it, the frontend consumes it read-only; mismatches are reported in `HANDOFF_CLAUDE.md`, not patched in `api/`.
4. Sequencing: Claude completes each assigned task and marks it `READY FOR CODEX` in `HANDOFF_CLAUDE.md` before the corresponding Codex task in `HANDOFF_CODEX.md` begins (the planning task is complete and marked YES). Codex marks `READY FOR CLAUDE` in `HANDOFF_CODEX.md` when an export or endpoint is usable. Claude may build against watermarked `FIXTURE - not data` files meanwhile. `HANDOFF_CODEX.md` was first written by Claude as a one-time exception; only Codex edits it afterwards.
5. Truthfulness: no fabricated statistics, locations, metrics or predictions in any file. UI fixtures must be named `FIXTURE - not data` and excluded from production builds.
6. No commits, pushes or deployments unless the user asks.
