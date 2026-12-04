# HousingGap AI

Artificiathon 2026 entry. Goal: flag where Cupertino's affordable (lower-income) housing pipeline is likely to fall short of its RHNA targets, with explainable predictions, a map and a scenario simulator.

Status: Phase 1 (data acquisition and feasibility). No model, frontend or deployment yet. See `HANDOFF.md` for evidence and the GO / NO-GO decision.

## Prediction target (fixed before final metrics)

Unit: an entitlement event for a project with deed-restricted lower-income units (HCD APR Table A2).
Label: `stalled` = no building permit within 730 days of entitlement.
Cohort: entitled 2018-01-01 to 2023-12-31. Projects whose window is not fully observed are excluded, never labelled negative.
Split: train 2018-2021, validate 2022, test 2023. Geographic holdout: Santa Clara County. Cupertino is a case study only (3 labelled events).
City-level shortfall is derived later by aggregating project-level conversion probabilities against remaining RHNA.

## Reproduce

```
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/acquire.py        # pinned CKAN resources + data/raw/MANIFEST.json (sha256)
.venv/bin/python scripts/build_cohort.py   # data/processed/*.parquet, reports/cohort_build.json
.venv/bin/python scripts/validate.py       # reports/feasibility_metrics.json, linkage audit sample
.venv/bin/python -m pytest -q tests
```

## Data

All from data.ca.gov, HCD APR (self-reported by jurisdictions, not audited by HCD). APR dataset licence listed as CC0; RHNA progress dataset listed as public domain. `data/raw` and `data/processed` are git-ignored; `acquire.py` rebuilds them.
