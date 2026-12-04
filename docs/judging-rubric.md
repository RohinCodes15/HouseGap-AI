# Judging rubric mapping (PROVISIONAL)

The actual Artificiathon 2026 rubric (10 criteria, 40 points) was not included in the task and a web search on 2026-12-04 found no published copy. The ten criteria and the 4-points-each split below are an ASSUMPTION built from common hackathon rubrics. Do not treat the names or weights as official. When the user supplies the real rubric, replace the "Criterion" column and re-point the rows; the feature and evidence columns are designed to survive that swap.

Evidence rule: nothing in the "Evidence" column may be asserted in a demo or write-up unless the artifact exists. Status values: Planned, Needs Codex, Needs Claude, Done.

| # | Assumed criterion (4 pts each) | Features that earn it | Required evidence | Owner | Status |
|---|---|---|---|---|---|
| 1 | Problem relevance and civic impact | Landing narrative; dashboard progress vs RHNA for Cupertino; pace-needed arithmetic | Observed figures with sources (RHNA progress file, cycle 5 and 6); statewide 9.1% cycle 5 statistic | Claude (UI), Codex (export) | Planned |
| 2 | Originality and innovation | Provenance model (observed / modeled / hypothetical); 730-day pipeline-attrition framing; APN-based permit linkage | Originality scan in `HANDOFF.md` (descriptive tools only found; no California ML shortfall predictor found, unverified for private tools); linkage audit | Claude, Codex | Planned |
| 3 | Technical complexity and engineering quality | Typed frontend with runtime API validation; accessible map; reproducible pipeline | Test suites (unit, axe, Playwright), CI-style run log, reproducible scripts with manifest hashes | Claude (frontend), Codex (pipeline) | Planned |
| 4 | AI/ML quality and soundness | Project-level 730-day model with temporal and geographic holdout, calibration, baselines | Evaluation report with test-year 2023 and Santa Clara holdout metrics, per-category and Los Angeles-separate results, baseline comparison | Codex | Needs Codex |
| 5 | Data rigor and honesty | Methodology center: label definition, censoring, linkage audit, limitations | Audit results (strict precision 91.7% on 60 pairs), `feasibility_metrics.json`, limitation list including 2023 drift and Cupertino n=3 | Codex (numbers), Claude (display) | Evidence exists from Phase 1; display Planned |
| 6 | Explainability and transparency | Predict screen: contribution bars with text equivalent, similar past projects, calibration note, model card | Model card, contribution method documented, similar-project retrieval | Codex (method), Claude (UI) | Needs Codex |
| 7 | User experience and design | Design system, responsive layouts, motion principles, municipal features (share URL, CSV, print brief) | Screenshots at 360/768/1440, keyboard-only walkthrough recording, Lighthouse report | Claude | Planned |
| 8 | Functionality and completeness | Six screens working end to end on real exports; scenario simulator | Playwright run covering the six flows; no placeholder numbers in production build (build check) | Claude | Planned |
| 9 | Accessibility, ethics and responsibility | WCAG 2.2 AA target, non-colour encoding, privacy-coarsened locations, clear "not a permit decision" guardrails, no causal claims | axe results, contrast test output, manual screen-reader notes in audit log, coarsening rule documented | Claude, Codex (coarsening export) | Planned |
| 10 | Feasibility, scalability and presentation | Static-deployable build, jurisdiction selector reusable beyond Cupertino, 2-minute demo script | Demo script, architecture diagram, statement of what is observed vs modeled vs hypothetical | Claude | Planned |

## Coverage notes
- How AI/ML is used has no dedicated row because the real criteria are unknown; rows 4 and 6 carry it. If the real rubric weights it separately, add a row evidenced by the model card and the evaluation report.
- `reports/feasibility_metrics.json` has `min_linkage_precision_audit: null`; the audited 91.7% lives only in `HANDOFF.md`. Codex task C6 records it in a machine-readable report the UI can read; until then cite `HANDOFF.md`.
- Criteria 4 and 6 depend on a trained model that does not exist yet. If it is not delivered, those rows are scored honestly on method and evaluation design, not on invented output, and the UI shows the "model not yet trained" state.
- Criterion 1 evidence includes the Cupertino figures; the RHNA "units reported" definition must be confirmed first.
- Criterion 5 is where the project is strongest today (two independent audits). Keep the audit trail visible.

## Demo script skeleton (2 minutes, to be written after implementation)
Problem (landing beat 1-2) 20 s; dashboard and explorer on Cupertino 35 s; predict with explanation 30 s; scenario with hypothetical banner 20 s; methodology and limitations 15 s.
