"""Assemble the PROVISIONAL, reproducible HousingGap development dataset.

Labels are Phase 1 linkage v2 (`stalled_hi`), audited at 55/60 strict precision. They are NOT
adjudicated, so the receipt is NO-GO (see reports/data_quality_gate.md) unless the user passes
--provisional-authorized, which writes a GO receipt flagged provisional for train/validation only.
The target is unchanged: permit linked in the pinned, self-reported APR within 730 days of entitlement.
"""
import argparse
from hashlib import file_digest
import json
from pathlib import Path
import sys

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT / "scripts"), str(ROOT)]

from common import HOLDOUT_COUNTY, HORIZON_DAYS, norm_apn_list  # noqa: E402
from ml.dataset_splits import COLUMNS, PARTITIONS, build_splits  # noqa: E402
from ml.entitlement_features import DATE_COLUMN, FEATURE_PROVENANCE, EntitlementFeatures  # noqa: E402
from negative_label_screen import load_raw, screen  # noqa: E402
from preprocess_cohort import REQUIRED, prepare  # noqa: E402

LABEL_SOURCE = "linkage_v2_provisional"
EXCLUDE_VERDICTS = {"APR-confirmed missed"}
HOLDOUTS = ("temporal_test", "geographic_test")
# Columns that can never reach the feature matrix (reports/data_quality_gate.md).
PROHIBITED_PREFIXES = ("BP_", "CO_", "bp_", "NO_BUILDING_PERMITS", "NO_OTHER_FORMS_OF_READINESS",
                       "NOTES", "PROJECT_NAME")
UNVERIFIED_ATTRIBUTES = {
    "UNIT_CAT": "Entitlement-year APR row; filing-time update history unavailable, so as-of date unknown",
    "TENURE": "Same as UNIT_CAT",
    "DR income-band counts": "Same; counts can be revised after entitlement",
    "DENSITY_BONUS_TOTAL": "Same; may be set at a later stage",
    "LATITUDE/LONGITUDE": "Geocode vintage unknown; also privacy-coarsening duty for under-5-unit projects",
}


def sha256_file(path: Path) -> str:
    with path.open("rb") as handle:
        return file_digest(handle, "sha256").hexdigest()


def project_groups(events: pd.DataFrame) -> pd.Series:
    """Connected components over shared (jurisdiction, APN | tracking id | house-street) tokens.

    Deterministic; the id is the smallest member event id. UNREVIEWED: APN-based merging can
    under-merge subdivisions whose lots carry distinct APNs.
    """
    parent = {int(e): int(e) for e in events.event_id}

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    owner: dict = {}
    for event_id, juris, apn, tid, addr in zip(events.event_id, events.J, norm_apn_list(events.APN),
                                               events.tid, events.addr):
        tokens = [(juris, "apn", a) for a in apn] + [(juris, "tid", tid)] * pd.notna(tid) \
            + [(juris, "addr", addr)] * pd.notna(addr)
        for token in tokens:
            root_a, root_b = find(int(event_id)), find(owner.setdefault(token, int(event_id)))
            parent[max(root_a, root_b)] = min(root_a, root_b)
    return pd.Series([f"grp_{find(int(e)):05d}" for e in events.event_id], index=events.index)


def assign_label_status(events: pd.DataFrame, verdicts: pd.Series) -> pd.Series:
    """Map v2 flags to the split builder's vocabulary and assert they agree with the v2 label."""
    horizon = pd.Timedelta(days=HORIZON_DAYS)
    linked = events.bp_hi.notna() & ((events.bp_hi - events.ent) <= horizon)
    if not linked.eq(events.stalled_hi.eq(0)).all():
        raise AssertionError("Dated permit evidence disagrees with stalled_hi")
    status = pd.Series("no_link", index=events.index)
    status[linked] = "linked"
    status[~events.observable_hi] = "right_censored"
    if (linked & ~events.observable_hi).any():
        raise AssertionError("A linked event cannot be unobservable")
    status[events.event_id.map(verdicts).isin(EXCLUDE_VERDICTS)] = "unresolved"
    return status


def contested_credit_events(a2_events: pd.DataFrame, a2_permits: pd.DataFrame) -> set:
    """Events whose credited permit row was also a candidate for another event (same tier)."""
    from build_cohort import _credit_once, _pairs, explode_apns
    pairs = pd.concat([_pairs(a2_events, a2_permits, ["J", "tid"], "tid"),
                       _pairs(explode_apns(a2_events), explode_apns(a2_permits), ["J", "apn"], "apn")])
    shared = pairs.groupby(["bp_row", "tier"]).event_id.nunique()
    winners = _credit_once(pairs).join(shared.rename("n_candidates"), on=["bp_row", "tier"])
    return set(winners.loc[winners.n_candidates.gt(1), "event_id"])


def reconcile_candidates(events: pd.DataFrame, candidates: pd.DataFrame) -> pd.DataFrame:
    """One-to-one join of v2 events to preprocess candidates on (jurisdiction, entitlement date, identity)."""
    cand = candidates.assign(
        _key=list(zip(candidates.JURIS_NAME, candidates.ENT_APPROVE_DT1,
                      candidates.identity.str.split(":", n=1).str[1])))
    ev = events.assign(_key=list(zip(events.J, events.ent, events.dedup_key)))
    if cand._key.duplicated().any() or ev._key.duplicated().any():
        raise ValueError("Join keys must be unique on both sides")
    merged = ev.merge(cand[["_key", "source_row"]], on="_key", how="left", validate="one_to_one")
    return merged.drop(columns="_key")


def split_input(events: pd.DataFrame, eligible: pd.Series, status: pd.Series, groups: pd.Series) -> pd.DataFrame:
    date = lambda s: s.dt.strftime("%Y-%m-%d")  # noqa: E731
    linked = status.eq("linked")
    return pd.DataFrame({
        "event_id": events.event_id.map("E{:05d}".format), "project_group_id": groups,
        "county": events.county, "entitlement_date": date(events.ent), "observation_end": date(events.obs_end),
        "permit_date": date(events.bp_hi.where(linked)), "cohort_status": eligible.map({True: "eligible", False: "excluded"}),
        "label_status": status,
    })[COLUMNS]


def assert_matrix_columns(columns) -> None:
    allowed = {"entitlement_year", "approval_date_missing", "approval_month_missing", "approval_month_unseen"}
    bad = [c for c in columns if c not in allowed and not c.startswith("approval_month_")
           or c.startswith(PROHIBITED_PREFIXES)]
    if bad:
        raise AssertionError(f"Prohibited or unlisted feature columns: {bad}")


def build(events: pd.DataFrame, verdicts: pd.Series, candidates: pd.DataFrame, contested: set):
    """Pure assembly: returns (membership, split_audit, dev, holdout_features, holdout_labels, state, notes)."""
    events = reconcile_candidates(events, candidates).reset_index(drop=True)
    matched = events.source_row.notna()
    eligible = events.primary & matched
    groups, status = project_groups(events), assign_label_status(events, verdicts)
    membership, audit = build_splits(split_input(events, eligible, status, groups))
    key = events.event_id.map("E{:05d}".format)
    frame = events.assign(event=key, project_group_id=groups, label_status=status).set_index("event")
    frame["partition"] = membership.set_index("event_id").partition
    dates = frame[["ent"]].rename(columns={"ent": DATE_COLUMN})
    train_ids = frame.index[frame.partition.eq("train")]
    state = EntitlementFeatures.fit_training(dates.loc[train_ids], training_ids=train_ids)
    matrix = state.transform(dates.loc[frame.index[frame.partition.notna()]])
    assert_matrix_columns(matrix.columns)
    kept = frame.loc[matrix.index]
    meta = pd.DataFrame({
        "project_group_id": kept.project_group_id, "partition": kept.partition, "county": kept.county,
        "entitlement_date": kept.ent.dt.strftime("%Y-%m-%d"), "last_report_year": kept.obs_end.dt.year,
        "label_status": kept.label_status,
        "permit_linked_730d": kept.label_status.eq("linked").astype("uint8"), "label_source": LABEL_SOURCE,
        "negative_screen_verdict": kept.event_id.map(verdicts), "contested_credit": kept.event_id.isin(contested),
        "candidate_source_row": kept.source_row.astype("Int64"),
    })
    in_dev = meta.partition.isin(["train", "validation"])
    dev = meta[in_dev].join(matrix[in_dev])
    hold = meta[~in_dev]
    return membership, audit, dev, matrix[~in_dev].join(hold[["partition"]]), hold, state, {
        "eligible": int(eligible.sum()), "matched_candidates": int(matched.sum()),
        "primary_without_candidate": int((events.primary & ~matched).sum()),
        "group_sizes": groups.value_counts().describe().round(2).to_dict(),
        "largest_groups": groups.value_counts().head(5).to_dict(),
        "status_counts": status.value_counts().to_dict(),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output_dir", type=Path, help="New directory (refuses to overwrite)")
    parser.add_argument("--audit-json", type=Path, default=ROOT / "reports" / "training_dataset_audit.json")
    parser.add_argument("--provisional-authorized", action="store_true",
                        help="Write a GO receipt marked provisional. Requires the user's explicit authorization.")
    args = parser.parse_args()
    raw_csv, all_pq, primary_pq = (ROOT / "data/raw/tablea2.csv", ROOT / "data/processed/cohort_all.parquet",
                                   ROOT / "data/processed/cohort_primary.parquet")
    allx, primary = pd.read_parquet(all_pq), pd.read_parquet(primary_pq)
    candidates, _, prep = prepare(pd.read_csv(raw_csv, usecols=REQUIRED, dtype="string", keep_default_na=False))
    negatives = primary[primary.stalled_hi.eq(1)]
    verdicts = screen(load_raw(raw_csv), negatives).set_index("event_id").negative_screen_verdict
    from build_cohort import VALID_MAX, VALID_MIN, load_a2
    a2 = load_a2()
    permits = a2[a2.BP_ISSUE_DT1.between(VALID_MIN, VALID_MAX)].rename(columns={"BP_ISSUE_DT1": "bp"})
    permits = permits.assign(bp_row=permits.index, row_ent=permits.ENT_APPROVE_DT1)
    contested = contested_credit_events(allx, permits)
    membership, audit, dev, _hold_x, _hold_y, state, notes = build(allx, verdicts, candidates, contested)

    args.output_dir.mkdir(parents=True, exist_ok=False)
    out = args.output_dir
    membership.to_csv(out / "split_membership.csv", index=False, lineterminator="\n")
    dev.to_parquet(out / "dev_dataset.parquet")
    # Holdout features and labels are never written: nothing here can leak into tuning.
    (out / "feature_state.json").write_text(json.dumps(
        {"median_year": float(state.median_year), "months": [int(m) for m in state.months], "fitted_on": "partition == train only"},
        indent=2, sort_keys=True) + "\n")
    receipt = {
        "decision": "NO-GO", "approved": False, "label_source": LABEL_SOURCE,
        "reason": "Labels are provisional linkage v2; canonical permit adjudication and reviewed project groups are missing.",
        "cohort_sha256": sha256_file(out / "dev_dataset.parquet"),
    }
    if args.provisional_authorized:
        runner = dev.reset_index(names="event_id")[["event_id", "project_group_id", "county", "partition",
                                                    "entitlement_date", "label_status"]]
        runner = runner.rename(columns={"entitlement_date": DATE_COLUMN}).reset_index(drop=True)
        runner.to_parquet(out / "dev_runner_input.parquet", index=False)
        receipt = {
            "decision": "GO", "approved": False, "provisional": True, "authorized_by": "user",
            "authorization": "User asked for Codex to be able to train the four baselines now (session 2026-12-04).",
            "label_source": LABEL_SOURCE, "labels_adjudicated": False, "scope": "train and validation only",
            "limitations": ("Results are exploratory. Labels are unadjudicated linkage v2 (strict precision 55/60). "
                            "Do not report as validated accuracy, and do not open the 2023 or Santa Clara holdouts."),
            "cohort_sha256": receipt["cohort_sha256"],
            "development_sha256": sha256_file(out / "dev_runner_input.parquet"),
        }
    (out / "release_receipt.json").write_text(json.dumps(receipt, indent=2, sort_keys=True) + "\n")
    summary = {
        "policy": "housinggap_dev_dataset_v0_provisional", "target_horizon_days": HORIZON_DAYS,
        "holdout_county": HOLDOUT_COUNTY, "split_audit": audit, "assembly": notes,
        "negative_screen": verdicts.value_counts().to_dict(),
        "contested_credit_events": len(contested), "preprocess_summary": {
            k: prep[k] for k in ("input_rows", "identified_event_keys", "event_keys_with_entitlement_year_row",
                                 "conflicting_event_keys", "retained_candidates", "candidates_with_window_open")},
        "feature_provenance": {
            "verified_in_matrix": {k: list(v) for k, v in FEATURE_PROVENANCE.items()},
            "excluded_unverified": UNVERIFIED_ATTRIBUTES,
            "prohibited": list(PROHIBITED_PREFIXES),
        },
        "inputs_sha256": {p.name: sha256_file(p) for p in (raw_csv, all_pq, primary_pq, ROOT / "data/raw/MANIFEST.json")},
        "code_sha256": {p: sha256_file(ROOT / p) for p in (
            "scripts/build_training_dataset.py", "scripts/negative_label_screen.py", "scripts/preprocess_cohort.py",
            "ml/dataset_splits.py", "ml/entitlement_features.py", "scripts/build_cohort.py")},
        "outputs_sha256": {p.name: sha256_file(p) for p in sorted(out.iterdir())},
        "release_decision": receipt["decision"],
    }
    text = json.dumps(summary, indent=2, sort_keys=True, default=str) + "\n"
    (out / "training_dataset_audit.json").write_text(text)
    args.audit_json.write_text(text)
    print(f"wrote {out} ; partitions={ {k: v['events'] for k, v in audit['partitions'].items()} }")


if __name__ == "__main__":
    main()
