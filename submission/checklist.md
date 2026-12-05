# Submission checklist

The real Artificiathon rubric was never supplied; `docs/judging-rubric.md` marks its 10 criteria x 4 points as assumed. Replace the "Rubric area" column when the real one is available.

## Materials in this folder
- [x] `technical_report.md` (one page)
- [x] `devpost.md`
- [x] `demo_script.md` (2:30)
- [x] `README_for_github.md` (root `README.md` still has a stale "Unfinished" checklist about removed chat and scenario features; replace it with this file's content, or trim it)
- [x] `checklist.md`

## Rubric coverage (assumed criteria)
| Rubric area | Evidence in repo |
|---|---|
| Problem and civic impact | Neighbors page, `ml/baseline/cupertino_peers.json`, RHNA progress |
| Originality | Provenance labels, 730-day attrition framing, APN linkage (originality scan in `HANDOFF.md`, partly unverified) |
| Technical quality | 107 Python tests, 50 frontend tests, lint, typecheck, build gate |
| ML soundness | `reports/model_evaluation.json`: temporal 2023 and Santa Clara geographic holdout, baselines, calibration |
| Data rigor | label definition, 91.7% strict linkage audit (60 pairs), drift and lag caveats |
| Explainability | factor bars with text equivalent, bootstrap range |
| Design and UX | Landing, Dashboard, Neighbors, Predict, Methodology, Brief, tour |
| Accessibility and ethics | contrast tests, axe checks, non-colour provenance shapes, "not a permit decision tool" |
| Feasibility | static build, no server or key |

## Before you submit (user actions)
- [ ] Decide whether to deploy (needs your go-ahead and the right Vercel account) and add the URL.
- [ ] Make the GitHub repo public, confirm `LICENSE`, and confirm no secrets (a scan found none in tracked files on 2026-12-04).
- [ ] Review the uncommitted changes, then commit and push yourself.
- [ ] Record the video from `demo_script.md`, 3 minutes or less, and read the Neighbors numbers as displayed.
- [ ] Fill Devpost fields: name, tagline, team, built-with, links, video, screenshots.
- [ ] Re-run `pytest`, `npm test`, `npm run build` the day you submit; update counts if they changed.

## Claims to never make
- "83% accuracy" (0.83 is AUC on a county holdout, mostly accessory units versus large buildings).
- Cupertino-specific accuracy (3 labelled events).
- That a predicted permit is a completed home, or that a project is "confirmed stalled".
- That the backend serves the model, or that the model is validated or approved for decisions.
- The chat assistant, scenario simulator or project map (removed).

## Known gaps to disclose if asked
- Splits not grouped by project; 2023 drift and reporting lag unexplained; model too optimistic on 2023.
- Backend final evaluation NO-GO (labels pending); `projects.json` export absent.
- Unverified: Safari, Firefox, screen reader, Lighthouse, mobile layout beyond overflow checks, print layout.
- Cupertino housing-element facts beyond the RHNA progress data are not verified; none are used.
