# HousingGap AI

Artificiathon 2026 entry. A static web app and Python pipeline that estimate, for an approved housing project with deed-restricted lower-income homes, the chance that **no building permit is linked within 730 days** in California's self-reported housing progress data, and compare Cupertino with its Santa Clara County neighbours.

**Status:** local only, not deployed. The backend API serves no model (the release is unapproved); the model used by the app is an exploratory, provisional result computed by `ml/train.py`.

## What is in the app
- **Neighbors:** Cupertino against 15 other Santa Clara County places: lower-income homes reported vs target (RHNA cycles 5 and 6) and how concentrated approvals are. Plain counts, no model.
- **Predict:** project inputs in, chance of a linked permit within 730 days out, with a 100-refit bootstrap range and the factors behind it. Runs in the browser.
- **Dashboard, Methodology, Brief:** observed figures, label definition, evaluation and limitations, a one-page brief with CSV.
Every figure is labelled Observed, Modeled or Hypothetical.

## Results (`reports/model_evaluation.json`)
| Check | Model | Baseline |
|---|---|---|
| 2023 temporal test, 582 projects, AUC | 0.67 (95% range 0.62 to 0.72) | 0.50 average guess, 0.57 unit type only |
| 2023 Brier | 0.169 | 0.186 |
| Santa Clara holdout (fit without it), 183 projects, AUC | 0.83 (0.78 to 0.89) | 0.72 unit type only |
| Santa Clara, 5+ units (136) / accessory units (40), AUC | 0.74 / 0.58 | |

AUC is a ranking score, not an accuracy percentage. On 2023 the model expected a 31% chance of a linked permit and 22% had one (too optimistic in all five calibration groups).

## Limits
- The label is "no permit linked within 730 days in self-reported data". It includes permits never reported or linked. A permit is not a completed home.
- Splits are not yet grouped by project or subdivision. 2023 has a label-drift or reporting-lag caveat (78% no link vs about 65% earlier).
- Cupertino has 3 labelled events (one project). No Cupertino-specific accuracy is claimed.
- Associations, not causes. Not a permit decision tool.
- The separate backend evaluation did not run (labels pending adjudication); `/v1/predict` and the model card return 503 until a release is approved.

## Reproduce
Needs Python 3 and Node 18+. macOS and Linux use `.venv/bin/python`; Windows uses `.venv/Scripts/python`.
```
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/acquire.py          # downloads pinned data.ca.gov files, writes data/raw/MANIFEST.json (sha256)
.venv/bin/python scripts/build_cohort.py     # data/processed/*.parquet
.venv/bin/python scripts/validate.py         # reports/feasibility_metrics.json
.venv/bin/python -m pytest -q tests          # 107 tests
.venv/bin/python ml/train.py                 # needs scikit-learn; writes api/exports/model.json and reports/model_evaluation.json
.venv/bin/python ml/baseline/cupertino_peers.py
```
Run the app:
```
cd frontend && npm install
npm run dev      # syncs data, serves http://localhost:5173
npm test         # 50 tests, includes Python-vs-browser model parity
npm run lint && npm run build
```
Optional read-only API: `.venv/bin/python -m api.server --evidence reports/cupertino_verified_facts.json --port 8000`.

## Data and licence
HCD Annual Progress Reports (listed CC0) and RHNA progress files (listed public domain) from data.ca.gov, self-reported by cities and not audited by HCD. Code: MIT (`LICENSE`). `data/raw` and `data/processed` are git-ignored; `acquire.py` rebuilds them.

## Layout
`scripts/` data pipeline, `ml/` model code, `api/` backend and exports, `frontend/` app, `reports/` evaluations, `HANDOFF*.md` evidence and decisions.
