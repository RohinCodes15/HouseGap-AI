# HousingGap AI

Read AGENTS.md first (rules, target definition, leakage rules) and HANDOFF.md (current evidence and decision).

Run scripts from the repo root with `.venv/bin/python scripts/<name>.py`; they import `scripts/common.py`.
Tests: `.venv/bin/python -m pytest -q tests`.

## Role and ownership

Claude Code exclusively owns frontend implementation and design: `frontend/**`, `docs/frontend-plan.md`, `docs/judging-rubric.md`, `HANDOFF_CLAUDE.md`. Claude Code must not edit `scripts/**`, `tests/**`, `ml/**`, `api/**`, `data/**`, `reports/**`, `requirements.txt`, `HANDOFF.md` or `HANDOFF_CODEX.md`, and must not train models or change the pipeline. Codex owns those and must never touch `frontend/**`. Full table and sequencing rules are in `AGENTS.md`.

Read `docs/frontend-plan.md` (design, provenance model, API proposal) and `HANDOFF_CLAUDE.md` (decisions, deliverables, blockers) before frontend work. Every screen must label content as Observed, Modeled or Hypothetical, and respect the 730-day target, the linkage limits and Cupertino's 3 labelled events.
