# Entitlement candidate preprocessing

**Remediation run complete. The training cohort remains blocked.** The C01–C04 data quality gate permits preprocessing remediation. This stage establishes the candidate entitlement rows and preserves source evidence for the next linkage review. It does not assign a binary label or replace the Phase 1 cohort. The gate was read from the previously verified scratch copy because the repository copy was unavailable.

## Changes

The new entry point, `scripts/preprocess_cohort.py`, checks required Table A2 columns and rejects duplicate CSV header names. It reads identifiers as strings, strips whitespace, converts known missing markers to null, parses ISO dates, and accepts only nonnegative integral unit counts. Reporting years must be integer calendar years in the input validation range. Missing unit bands remain missing. Eligibility requires positive **reported** deed-restricted lower-income units. A malformed unit band excludes the row because it can affect eligibility.

Candidate rows require a dated entitlement in 2018–2023 and a jurisdiction. Preliminary event keys use jurisdiction, entitlement date, and the full normalized APN set, with tracking ID and address as fallbacks. A row without an identity is excluded. The process selects within the entitlement year before deduplication, quarantines keys with conflicting non-null in-year values across category, tenure, county, or individual deed-restricted income bands, then picks the most complete remaining row and breaks ties by source record order. This deliberately conservative conflict rule can exclude legitimate revisions. Those records remain available for review. Event keys are preliminary until parcel revisions and repeat entitlements are reconciled.

The candidate file retains normalized source fields, the source row ID, deadline, nominal jurisdiction reporting cutoff, open-window status, and a pending label status. The permit date on the selected source row is retained as evidence only. The row ledger records a disposition for every input row, and the summary stores the input SHA-256. Taken together, these outputs allow a reviewer to retrieve the exact original CSV record. The candidate file contains restricted evidence fields and is unsuitable as a feature matrix.

## Pinned replay

Table A2 SHA-256 matched the manifest (`a9c491fcb13c1b29ab6cceeb3b0b4ab74e978bf1cb0a463f957b2207d54f9038`).

| Stage | Count |
|---|---:|
| Raw rows | 928,175 |
| Row-level date, income and jurisdiction filters passed | 3,996 |
| Preliminary event keys before entitlement-year selection | 3,301 |
| Preliminary keys with an entitlement-year row | 2,972 |
| In-year keys quarantined for attribute conflicts | 41 |
| Retained candidates awaiting linkage | 2,931 |
| Retained candidates with an open nominal window | 8 |

Phase 1 v2 selected 2,968 in-year events and published 2,944 labelled records. The in-year-first selection recovers four keys at that stage. The 2,931 candidates use a broader attribute conflict check and precede permit adjudication, suspect-nonreporter filtering, and outcome-based censoring. Comparing the two final counts directly would conflate different stages.

| Exclusive raw-row exclusion | Count |
|---|---:|
| Missing or invalid entitlement date | 754,699 |
| Outside entitlement window | 50,301 |
| No positive reported deed-restricted units | 119,179 |
| Outside entitlement year | 793 |
| Conflicting entitlement-year rows | 143 |
| Duplicate entitlement-year rows | 129 |

The row dispositions plus 2,931 selected source rows account for all 928,175 records. No date or numeric parsing failures occurred in the pinned run. The historical builder's out-of-range permit dates are a separate linkage validity issue.

| Field | Missing in raw rows after token normalization | Missing among candidates |
|---|---:|---:|
| APN | 8,832 | 3 |
| Prior APN | 851,888 | 2,740 |
| Tracking ID | 83,577 | 1,021 |
| Street address | 9,971 | 18 |
| Standardized address | 73,786 | 69 |
| Entitlement date | 754,699 | 0 |
| Permit date on selected source row | 298,935 | 2,570 |

Jurisdiction, county, reporting year, category, tenure, and each of the four deed-restricted unit fields had zero missing values in this run.

## Reproduce and verify

Place the supplied script under `scripts/` and the regression test under `tests/`. From the repository, use a fresh output directory. The script refuses to overwrite an existing directory.

```sh
cd ~/HousingGap
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=scripts .venv/bin/python -m pytest -p no:cacheprovider -q tests/test_cohort.py tests/test_preprocess_cohort.py
PYTHONDONTWRITEBYTECODE=1 .venv/bin/python scripts/preprocess_cohort.py data/raw/tablea2.csv "$(mktemp -d)/output"
```

The local run passed seven tests, including four new regressions covering schema checks, nullable and invalid values, suppression of missing identifiers, in-year priority, conflict quarantine, and open-window status. The run used a writable staging directory with the existing repository scripts on the import path. The repository itself is outside the writable workspace.

## Remaining gate evidence

Resolve canonical permit credit and parcel revisions, preserve winning permit identities and adjudication provenance, then apply the approved suspect-nonreporter and right-censoring rules. Open windows remain pending because an in-window permit can establish a positive before the deadline. Repeat the corrected linkage and negative-label audits before publishing a labelled release. Recall remains unverified.
