# HousingGap retrospective data splits

The deterministic split builder is implemented and verified on synthetic input. The preprocessing gate remains **NO-GO for training and final evaluation** on v2. An adjudicated cohort and reviewed project/subdivision grouping were unavailable, so the delivered manifests contain synthetic memberships only. The production entry point requires a release receipt bound to the exact input bytes.

## Split policy

| Priority | Partition | Eligible entitlement years | County |
|---:|---|---|---|
| 1, highest | Geographic test | 2018–2023 | Santa Clara |
| 2 | Temporal test | 2023 | Outside Santa Clara |
| 3 | Validation | 2022 | Outside Santa Clara |
| 4 | Training | 2018–2021 | Outside Santa Clara |

The highest partition represented in a reviewed group reserves the group. Rows in lower-priority partitions are purged, including non-Santa-Clara 2023 rows whose group crosses into Santa Clara. Rows remain in their own years and are never moved into another panel. The group reservation also includes excluded and unresolved records in the input, conservatively preventing a known held-out identity from entering development through another row. The ledger records every row and why it was retained or dropped. Zero project-group and geographic overlap are enforced on retained rows.

Only preprocessing-eligible, resolved binary outcomes enter a split. A negative requires nominal observation through entitlement plus 730 days. A positive requires permit evidence on days 0–730, inclusive, and on or before the observation cutoff. A known positive can enter the retrospective split before its full window closes. Unresolved and right-censored rows receive no partition. The cutoff is a coverage proxy, and archived release availability is required for a historical as-of backtest. This implementation is retrospective.

## Input and output contract

The approved input is a parquet with exactly these fields. Supply it after linkage adjudication and grouping, including excluded or unresolved records that may still reserve a project group.

| Field | Meaning |
|---|---|
| `event_id` | Globally unique, canonical string event ID |
| `project_group_id` | Reviewed global string ID for a connected project/subdivision group. Cross-county matches must use the same ID. |
| `county` | County name. Santa Clara and Santa Clara County map to the same holdout. |
| `entitlement_date`, `observation_end`, `permit_date` | Calendar dates. The permit date is the adjudicated same-project permit, when available. |
| `cohort_status` | `eligible` or `excluded`, assigned by approved preprocessing |
| `label_status` | `linked`, `no_link`, `unresolved`, or `right_censored` |

The split builder enforces overlap for the supplied groups. It depends on upstream identity review to detect parcel revisions and subdivision relations. Do not use singleton fallback groups for unreviewed identities. The candidate preprocessing artifact contains pending labels and is insufficient as split input.

A release receipt records `decision: GO` and `cohort_sha256` from the approved split-input parquet after the gate reopens. This is an integrity check on the documented approval and source bytes. Synthetic fixtures use `decision: SYNTHETIC_TEST` and their outputs remain marked as synthetic in the audit. The CLI writes `split_membership.csv` without row-level labels and `split_audit.json` with counts, year distributions, overlap checks and SHA-256 hashes of the input, receipt and membership. Preserve the files as a locked pair. Keep final-panel rows and labels out of fitting, feature selection, calibration, validation and tuning. Aggregate final class counts here are descriptive.

## Counts and verification

The following is a read-only **v2 inventory before group purging**, calculated from the saved primary parquet. These are provisional counts and do not constitute approved memberships.

| Nominal panel | Events | Linked within 730 days | No in-window link | Counts by entitlement year |
|---|---:|---:|---:|---|
| Training | 1,760 | 609 | 1,151 | 2018: 397, 2019: 459, 2020: 457, 2021: 447 |
| Validation | 451 | 135 | 316 | 2022: 451 |
| Temporal test | 550 | 122 | 428 | 2023: 550 |
| Geographic test | 183 | 70 | 113 | 2018: 25, 2019: 27, 2020: 39, 2021: 25, 2022: 35, 2023: 32 |

The synthetic CLI replay assigned seven of 12 events, purged three group conflicts, and excluded one unresolved case and one right-censored negative. It reported zero retained group overlaps and zero geographic violations. The example audit gives class counts and year coverage by panel. Repeated CLI runs produced byte-identical outputs. The CLI rejected the v2 parquet paired with the synthetic receipt. Ten tests passed, including seven split cases covering row-order invariance, duplicate IDs, missing groups, geographic and temporal priority, right censoring, early positives, and days 0/730/731.

After the gate reopens and the approved input and receipt exist, run from the repository:

```sh
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=.:scripts .venv/bin/python -m pytest -p no:cacheprovider -q tests/test_cohort.py tests/test_dataset_splits.py
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=scripts .venv/bin/python ml/dataset_splits.py approved.parquet release.json "$(mktemp -d)/splits"
```

The gate and temporal audit were read from verified scratch copies because the repository copies were unavailable. The repository was outside the writable workspace, so the implementation, examples and report are staged separately.
