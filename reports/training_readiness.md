# HousingGap training readiness

**NO-GO for training and final evaluation.** The preprocessing, split, and feature interfaces passed an integrated synthetic run. The real APR replay stops at entitlement candidates. All 2,931 real candidate labels are pending, and there is no approved release with adjudicated permit provenance and reviewed global project/subdivision groups.

## Evidence

| Check | Result |
|---|---|
| Pinned input and reproducibility | Replayed 928,175 Table A2 rows against SHA-256 `a9c491fcb13c1b29ab6cceeb3b0b4ab74e978bf1cb0a463f957b2207d54f9038`. The candidate parquet, raw-row ledger parquet, and summary JSON matched the prior replay byte for byte. |
| Candidate identity and coverage | 3,301 preliminary keys, 2,972 with in-year evidence, 41 conflicting keys quarantined, and 2,931 retained. Eight retained candidates have open nominal windows. All candidate source IDs and preliminary keys are unique. |
| Missingness and field provenance | Approval date and county are complete in the candidate file. Missing APN, tracking ID, street address and source-row permit date counts are 3, 1,021, 18 and 2,570. Every selected date and source year matched its referenced raw CSV record, and selected rows exactly matched retained dispositions in the full source ledger. |
| Label provenance | Source-row permit dates are audit evidence. They cannot establish adjudicated assignment to a canonical entitlement. All real labels remain `pending_linkage_remediation`. The synthetic test supplies separately declared adjudicated records by raw source ID and leaves permit dates out of the split membership and feature matrix. |
| Schema compatibility | The pending candidate schema is rejected as split input. In the synthetic join, the adjudication record supplies canonical event and group IDs, cohort and label status, and permit date. The candidate supplies recorded approval date, county and observation cutoff. The feature stage receives only `ENT_APPROVE_DT1` indexed by canonical event ID. |
| Duplicate isolation and holdouts | With seven synthetic candidates after raw deduplication, four were assigned, two were purged for project overlap and one was excluded for right censoring. The year-based group conflict and the cross-county group conflict both left the higher-priority row in place. Retained project overlap and geographic violations were both zero. Reversing split input order produced the same ledger. |
| Training-only feature state | Only the synthetic training event contributed to the year median and month vocabulary. Validation and both holdouts used the frozen state and triggered the unseen-month indicator without null features. Passing extra candidate rows to fit was rejected against the locked training IDs. |

## Partition evidence

| Partition | Synthetic rows (linked / no link) | Provisional v2 rows before purging (linked / no link) |
|---|---:|---:|
| Train outside Santa Clara, 2018–2021 | 1 (0 / 1) | 1,760 (609 / 1,151) |
| Validation outside Santa Clara, 2022 | 1 (0 / 1) | 451 (135 / 316) |
| Temporal test outside Santa Clara, 2023 | 1 (1 / 0) | 550 (122 / 428) |
| Geographic test, Santa Clara 2018–2023 | 1 (0 / 1) | 183 (70 / 113) |

The v2 figures are descriptive inventory from the split audit. Real holdout isolation remains unverified because there is no final membership manifest. The nominal panels are disjoint by county. The temporal audit found 64 jurisdiction/APN keys crossing proposed year boundaries, so nominal membership alone is insufficient. The 32 v2 Santa Clara events from 2023 belong only in the geographic panel.

## Verification commands

The repository copies of the component reports were unavailable. The run used the staged preprocessing, feature and split components and their corresponding reports. The repository is outside the writable workspace, so the report and new integration regression are staged separately.

```sh
cd ~/HousingGap
export PYTHONDONTWRITEBYTECODE=1
export PYTHONPATH="$PWD/scripts:/tmp/housinggap-preprocessing/scripts:/tmp/housinggap-features:/tmp/housinggap-splits"
.venv/bin/python -m pytest -p no:cacheprovider -q tests/test_cohort.py /tmp/housinggap-preprocessing/tests /tmp/housinggap-features/tests /tmp/housinggap-splits/tests /tmp/housinggap-readiness/tests
first="$(mktemp -d)/output"
.venv/bin/python /tmp/housinggap-preprocessing/scripts/preprocess_cohort.py data/raw/tablea2.csv "$first"
diff -r /tmp/housinggap-preprocessing-run "$first"
shasum -a 256 "$first"/*
```

The final targeted run passed all 26 tests. The initial synthetic fixture omitted `cohort_status`. I added it to the test-side adjudication record and reran the suite successfully. The reviewed component contracts required no production code change.

## What blocks a real end-to-end run

Correct canonical permit assignment and complete the renewed precision and negative-label checks in the gate. Produce a release-bound canonical event ledger with selected entitlement source rows, winning permit raw IDs and adjudications, and reviewed project/subdivision groups. Use it to regenerate the final membership and confirm zero actual group overlap before fitting. Verify entitlement-time availability before adding any source attribute beyond the recorded approval date. The present pipeline supports a retrospective design. Prospective validity requires dated release vintages and matured labels.

No real feature state was fitted and no final holdout was used for tuning. Negative-label recall remains unverified.
