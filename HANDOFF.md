# HANDOFF: Phase 1 feasibility (HousingGap AI)

Last updated: 2026-12-04. Status: Phase 1 complete; both audit rounds recorded. Decision: GO for Phase 2 (conditions below).

## What exists

- `scripts/acquire.py`: pinned CKAN resources, sha256 and CKAN metadata in `data/raw/MANIFEST.json`.
- `scripts/build_cohort.py`: entitlement cohort, permit linkage v2, censoring, primary-cohort filters.
- `scripts/validate.py`: data-quality, matching, sample-size, class-balance metrics, threshold checks, 60-pair linkage audit sample.
- `tests/test_cohort.py`: 3 tests (APN linkage across stage-changing tracking ids, censoring, permit-before-entitlement).
- Outputs: `reports/feasibility_metrics.json`, `reports/cohort_build.json`, `reports/linkage_audit_sample.csv`.
- Thresholds and target definition are in `scripts/common.py` and were set before the final numbers were computed.

## Data (all downloaded and inspected)

| Source | Rows | Years | Notes |
|---|---|---|---|
| HCD APR Table A (applications) | 358,313 | 2018-2025 | 529 jurisdictions; 366 Cupertino rows |
| HCD APR Table A2 (entitlements, permits, occupancy) | 928,175 | 2018-2025 | 534 jurisdictions; 857 Cupertino rows |
| RHNA progress cycles 5 and 6 | 539 each | n/a | Cupertino cycle 6: VLI 41 of 1,193, LI 41 of 687, MOD 42 of 755, above-mod 135 of 1,953 |

Licence per data.ca.gov pages (opened by a research subagent): APR dataset CC0; RHNA progress "Other (Public Domain)". Both state the data is self-reported and not verified by HCD. The HCD APR dashboard page states no licence and links a Conditions of Use page that was not retrieved. The GIS "Housing Element Open Data Project" item says "intended for informational purposes only" and has no site-inventory layer; a Cupertino site-inventory parcel layer was not found. Cupertino's adopted site inventory is a PDF list on the city page (parcel/APN data availability unverified, no licence stated).

Data-quality facts (from `reports/feasibility_metrics.json`): tracking id missing in about 9% of A and A2 rows; APN missing 0.3% (A) and 0.9% (A2); exact duplicate rows 2,655 (A) and 6,046 (A2); 104 invalid permit dates dropped. Approved Table A projects match Table A2 by APN 88.5% overall, 80.3% for deed-restricted lower-income projects, 60% for Cupertino (by tracking id: 70.3%, 51.7%, 57.7%). APN matching is many-to-many (about 9.5% of APNs carry more than one tracking id), so match rate is not precision.

## Target and cohort

Entitled projects with deed-restricted lower-income units, entitled 2018-01-01 to 2023-12-31; label `stalled` = no linked building permit within 730 days. Right-censored events are excluded. Non-deed-restricted lower-income units (20,780 entitlement rows, 87% ADUs, imputed affordability) are excluded from the target.

Linkage v2 (after audit round 1): APN with leading zeros stripped plus tracking id; each permit credited to one entitlement; permits belonging to a later entitlement rejected. Address matching is a sensitivity tier only.

| Metric | Value |
|---|---|
| Entitlement events (deduped) | 3,301 |
| Primary labelled cohort (entitlement-year row, non-suspect jurisdictions, window observed) | 2,944 |
| Stalled share, primary | 68.2% |
| Stalled share, all observable events, high-confidence / with address | 66.1% / 63.1% |
| Permit resolved share of 3,301: own tracking id / APN tier / union / union+address | 16.5% / 45.4% / 46.6% / 51.3% |
| Stalled share by entitlement year 2018..2023 | 58.3, 66.7, 64.3, 68.6, 70.2, 78.0% |
| Stalled share by unit category (5+ / ADU / SFD) | 72.0 / 37.5 / 41.4% (5+ is 2,499 of 2,944 events) |
| Jurisdictions with any / 3 or more labelled events | 287 / 155 |
| Test year 2023 events; Santa Clara County events (stalled share) | 582; 183 (61.7%) |
| Median days entitlement to permit (resolved) | 408 |
| Cupertino labelled events | 3, all stalled: Vallco 10123 N Wolfe Rd (1,201 lower-income units, entitled 2018-09-21), 1 unit (2022), 3 units (2023) |

Jurisdiction-level alternative target (rejected): in cycle 5 only 9.1% of 539 jurisdictions met both the very-low and low income RHNA shares (12.1% met very-low), so the label is near degenerate, and cycle 6 outcomes are not yet observed.

## Audit

Round 1 (independent Opus auditor, own code): reproduced my cohort counts exactly (3,306 events, 3,300 labelled, 64.2% stalled, 182 jurisdictions with 3 or more events, 603 in 2023, 195 Santa Clara). Strict linkage precision was 51 of 60 (85%), lenient 59 of 60; only one failure likely changed a label. It found: permits credited to several entitlements, a 6% recall gap from leading zeros and address formats, 334 events selected only because a later-year row exists, 13 jurisdictions with at least 5 events all stalled, and 2023 label drift. Fixes 1 (single credit) and 3 (in-year row, suspect non-reporters, limited to jurisdictions with zero links) are implemented in v2; address linking is sensitivity only; project/subdivision-grouped splits and per-category reporting are Phase 2 requirements.

Round 2 (independent Opus auditor, re-derived counts with own code, then judged the 60 sampled links on v2): linkage precision strict 55 of 60 (91.7%), lenient 59 of 60 (98.3%); 1 pair DIFFERENT (LA, 10757 Wilkins; label unchanged), 4 CANNOT JUDGE (3 would flip a label if wrong: LA 321 N Madison, Lancaster E Ave H-13, Long Beach 635 Pine). Pre-registered threshold 0.90 is met on the strict figure. Independent recount matches event counts exactly (3,301 events; 2,972 with an entitlement-year row; 2,954 after dropping the one suspect jurisdiction, Parlier, versus 2,944 primary here; the 10-event gap is from the pipeline's observability filter, not re-reconciled). Auditor's permit-linked share of all 3,301 events is 45.8% against this pipeline's 46.6% (about 26 events, likely tokenisation differences; unreconciled). On the in-year cohort only, the linked share is about 43%. Side finding: crediting each permit to the nearest preceding entitlement can mislabel an earlier entitlement of the same project as stalled (seen in about 4 of 60 sampled pairs). Audit sample is 60 pairs, so precision has a wide interval (roughly 82 to 97% at 95% for 55 of 60).

## Leakage rules for Phase 2

Features only from the entitlement-year row. Exclude `BP_*`, `CO_*`, `NO_BUILDING_PERMITS`, `NO_OTHER_FORMS_OF_READINESS`, `NOTES`, `PROJECT_NAME`, tracking-id text, row counts and any later-year row.

## Known limitations

- "Stalled" mixes real stalls with permits that were never reported or never linked. 67% of stalled events never appear in a later reporting year, so absence cannot be verified inside A2. 13 jurisdictions with 5 or more events remain 100% stalled; only jurisdictions with zero linked permits are dropped.
- The 2023 cohort stalls at 78% versus about 65% earlier; label drift or reporting lag. Report temporal results with this caveat.
- Cupertino has 3 labelled events; it is a case study, not a test set. Its story is one project (Vallco, 1,201 of 1,880 lower-income RHNA units, about 64%).
- Santa Clara holdout mixes large San Jose projects with Saratoga ADUs; report per unit category. Los Angeles is about a third of events; report separately.
- Cupertino facts not yet verified from opened official sources: city-site and HCD PDFs did not parse; see unverified list below.

## Cupertino problem statement: source status

Verified from downloaded data: RHNA cycle 5 progress (very-low 48 of 356, low 19 of 207) and cycle 6 progress to date (above). Verified by opened page (city 6th cycle Housing Element page): HCD letter dated Sept 4, 2024 found the element adopted May 14, 2024 compliant.
Unverified (search snippet only or unreadable PDF; do not cite until opened): total RHNA 4,588 and 5,881-unit certified capacity; HCD technical-assistance letter on Vallco SB 35 (Sept 2021); HCD letters of Nov 2025 and March 2026 about builder's remedy applications and No Net Loss; 2024 APR figures (80 units permitted, 178 completed); ACS cost-burden figures were not obtained.

## Originality (research subagent, URLs seen in search results; only the HCD dashboard page was opened)

Official and advocacy tools found are descriptive: HCD APR dashboard, ABAG mirror, YIMBY Law Housing Element dashboard, city dashboards. Closest analogues: City of Los Angeles parcel-level development-probability regression (Housing Element appendix), UC Davis RHNA audit (probability-adjusted capacity, not ML), Brookings Home Genome (ML for parcel matching), an Australian pipeline NLP preprint. No California ML RHNA-delivery-shortfall predictor was found; unverified whether private tools exist.

## Decision

**GO for Phase 2**, scoped as a project-level model: P(entitled deed-restricted lower-income project gets a building permit within 730 days), temporal split train 2018-2021 / validate 2022 / test 2023, Santa Clara County geographic holdout, aggregated to a Cupertino expected-delivery view against remaining RHNA.

Evidence: all five pre-registered quantitative thresholds pass (labelled N 2,944 vs 1,500; stalled share 68.2%, minority class 31.8% vs 15%; 155 jurisdictions with 3 or more events vs 100; 582 test-year events vs 300; 183 Santa Clara events vs 30) and the audited linkage precision is 91.7% strict vs 0.90. Two independent audits reproduced the cohort sizes.

Conditions Phase 2 must honour:
1. Group splits by project/subdivision (Palmdale, Imperial contribute many events from single subdivisions); report metrics per unit category and for Los Angeles separately.
2. Report the 2023 test year with the drift caveat (78% stalled vs about 65% earlier) and add a reporting-lag sensitivity (e.g., drop jurisdictions whose last report year is before 2025).
3. State in every result that the label is "no permit linked within 730 days in self-reported APR data", which includes unreported or unlinked permits. Never present it as confirmed stalling.
4. Treat Cupertino as a case study: 3 labelled events, one project (Vallco) carries about 64% of its lower-income RHNA. Do not claim Cupertino-specific accuracy. Shortfall forecasts must come from aggregating project-level probabilities with uncertainty, not from a Cupertino-trained model.
5. Open and verify the unverified Cupertino sources listed above before they appear in the app or pitch.

Not done in Phase 1: Cupertino site-inventory parcel data (PDF only, no licence found), ACS cost-burden figures, a recall audit of stalled labels (round 1 estimated about 6% of stalled events would flip with address matching, unverified), and a rerun of the audit on the final scripts beyond the 60-pair sample.
