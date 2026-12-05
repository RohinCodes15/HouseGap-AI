# HousingGap AI

Read AGENTS.md first (rules, target definition, leakage rules) and HANDOFF.md (current evidence and decision). The official judging rubric is `docs/judging-rubric.md` (Bay Area high school hackathon, Advanced division, 40 points). Never write a school name anywhere.

Run scripts from the repo root with `.venv/bin/python scripts/<name>.py`; they import `scripts/common.py`.
Tests: `.venv/bin/python -m pytest -q tests`.

## Role and ownership

Claude Code owns frontend implementation and design (`frontend/**`, `docs/frontend-plan.md`, `docs/judging-rubric.md`, `HANDOFF_CLAUDE.md`) and, since 2026-12-04 at the user's direction, the in-app model and assistant (`ml/train.py`, `ml/assistant/**`, `api/exports/model.json`, `reports/model_evaluation.json`, `.claude/skills/**`, `.agents/skills/**`). Claude Code must not edit `scripts/**`, `tests/**`, the rest of `api/**`, `data/**` or `reports/**`, `requirements.txt`, `HANDOFF.md` or `HANDOFF_CODEX.md`, and must not change the cohort, target or labels. Codex owns those and must never touch `frontend/**`. `README.md`, `AGENTS.md`, `CLAUDE.md` and `.gitignore` are shared: edit only your own sections. Full table, to-do lists and sequencing rules are in `AGENTS.md`. Use `/skill-picker` to choose skills for a task.

Read `docs/frontend-plan.md` (design, provenance model, API proposal) and `HANDOFF_CLAUDE.md` (decisions, deliverables, blockers) before frontend work. Every screen must label content as Observed, Modeled or Hypothetical, and respect the 730-day target, the linkage limits and Cupertino's 3 labelled events.
