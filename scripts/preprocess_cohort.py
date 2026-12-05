"""Prepare entitlement candidates for linkage remediation from pinned APR Table A2."""
import argparse
import csv
from hashlib import file_digest
import json
from pathlib import Path

import pandas as pd

from common import COHORT_END, COHORT_START, HORIZON_DAYS, LOWER_INCOME_DR, norm_apn_list, norm_id

DATE_COLUMNS = ["ENT_APPROVE_DT1", "BP_ISSUE_DT1"]
ATTRIBUTES = ["UNIT_CAT", "TENURE", *LOWER_INCOME_DR]
REQUIRED = ["JURIS_NAME", "CNTY_NAME", "YEAR", "APN", "PRIOR_APN",
            "JURS_TRACKING_ID", "STREET_ADDRESS", "STD_ADDRESS", *DATE_COLUMNS, *ATTRIBUTES]


def prepare(raw):
    missing = sorted(set(REQUIRED) - set(raw.columns))
    if missing:
        raise ValueError(f"Missing Table A2 columns: {', '.join(missing)}")
    rows = raw[REQUIRED].astype("string").apply(lambda col: col.str.strip())
    missing_tokens = {"", "NA", "N/A", "NAN", "NONE", "NULL", "<NA>"}
    for col in REQUIRED:
        rows[col] = rows[col].mask(rows[col].str.upper().isin(missing_tokens))
    raw_missing = rows.isna().sum().to_dict()
    invalid = {}
    for col in DATE_COLUMNS:
        parsed = pd.to_datetime(rows[col], format="%Y-%m-%d", errors="coerce")
        invalid[col] = int((rows[col].notna() & parsed.isna()).sum())
        rows[col] = parsed

    for col in ["YEAR", *LOWER_INCOME_DR]:
        parsed = pd.to_numeric(rows[col], errors="coerce")
        valid = parsed.mod(1).eq(0) & parsed.between(0, 2**31 - 1)
        if col == "YEAR":
            valid &= parsed.between(1900, 2100)
        invalid[col] = int((rows[col].notna() & ~valid.fillna(False)).sum())
        if col in LOWER_INCOME_DR:
            if "invalid_units" not in rows:
                rows["invalid_units"] = False
            rows["invalid_units"] |= rows[col].notna() & ~valid.fillna(False)
        rows[col] = parsed.where(valid).astype("Int64")

    rows["source_row"] = range(len(rows))
    rows["JURIS_NAME"] = rows.JURIS_NAME.str.upper()
    rows["CNTY_NAME"] = rows.CNTY_NAME.str.upper()
    rows["dr_units_reported"] = rows[LOWER_INCOME_DR].sum(axis=1, min_count=1)
    rows["exclusion"] = pd.Series(pd.NA, index=rows.index, dtype="string")

    filters = [
        ("missing_or_invalid_entitlement_date", rows.ENT_APPROVE_DT1.isna()),
        ("outside_entitlement_window", ~rows.ENT_APPROVE_DT1.between(COHORT_START, COHORT_END)),
        ("invalid_deed_restricted_counts", rows.invalid_units),
        ("no_positive_reported_deed_restricted_units", ~rows.dr_units_reported.gt(0).fillna(False)),
        ("missing_jurisdiction", rows.JURIS_NAME.isna()),
    ]
    for reason, rejected in filters:
        rows.loc[rows.exclusion.isna() & rejected, "exclusion"] = reason

    events = rows.loc[rows.exclusion.isna()].copy()
    apn = norm_apn_list(events.APN).str.join("|").replace("", pd.NA)
    tid = norm_id(events.JURS_TRACKING_ID)
    addr = (events.STREET_ADDRESS.str.upper().str.replace(r"[^A-Z0-9]+", " ", regex=True)
            .str.strip().replace("", pd.NA))
    events["identity"] = ("apn:" + apn).fillna("id:" + tid).fillna("address:" + addr)
    no_id = events.identity.isna()
    events.loc[no_id, "exclusion"] = "missing_identity"
    keys = ["JURIS_NAME", "identity", "ENT_APPROVE_DT1"]
    identified = events.loc[~no_id].copy()
    in_year = identified.YEAR.eq(identified.ENT_APPROVE_DT1.dt.year).fillna(False)
    events.loc[identified.index[~in_year], "exclusion"] = "outside_entitlement_year"
    selected = identified.loc[in_year]
    group = selected.groupby(keys, sort=False)
    conflict = group[ATTRIBUTES + ["CNTY_NAME"]].transform("nunique").gt(1).any(axis=1)
    events.loc[selected.index[conflict], "exclusion"] = "conflicting_entitlement_year_rows"
    consistent = selected.loc[~conflict].copy()
    consistent["missing_attributes"] = consistent[ATTRIBUTES + ["CNTY_NAME"]].isna().sum(axis=1)
    ordered = consistent.sort_values(["missing_attributes", "source_row"])
    duplicates = ordered.duplicated(keys)
    events.loc[ordered.index[duplicates], "exclusion"] = "duplicate_entitlement_year_row"
    rows.loc[events.index, "exclusion"] = events.exclusion

    candidate = ordered.loc[~duplicates].copy()
    candidate["deadline"] = candidate.ENT_APPROVE_DT1 + pd.Timedelta(days=HORIZON_DAYS)
    cutoff = rows.groupby("JURIS_NAME").YEAR.max()
    candidate["observation_end"] = pd.to_datetime(
        candidate.JURIS_NAME.map(cutoff).astype("string") + "-12-31", format="%Y-%m-%d", errors="coerce"
    )
    candidate["window_closed"] = candidate.deadline.le(candidate.observation_end)
    candidate["label_status"] = "pending_linkage_remediation"

    counts = rows.exclusion.fillna("retained_candidate").value_counts().to_dict()
    assert sum(counts.values()) == len(raw)
    summary = {
        "input_rows": len(raw), "date_and_income_eligible_rows": len(events),
        "identified_event_keys": len(identified.drop_duplicates(keys)),
        "event_keys_with_entitlement_year_row": len(selected.drop_duplicates(keys)),
        "conflicting_event_keys": len(selected.loc[conflict].drop_duplicates(keys)),
        "retained_candidates": len(candidate),
        "candidates_with_window_open": int((~candidate.window_closed).sum()),
        "row_dispositions": counts, "input_missing": raw_missing, "input_invalid": invalid,
        "candidate_missing": candidate[REQUIRED].isna().sum().to_dict(),
    }
    return candidate.drop(columns=["exclusion", "invalid_units", "missing_attributes"]), rows[
        ["source_row", "exclusion"]
    ], summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("table_a2", type=Path)
    parser.add_argument("output_dir", type=Path, help="New directory for remediation artifacts")
    args = parser.parse_args()
    with args.table_a2.open(encoding="utf-8-sig", newline="") as source:
        header = next(csv.reader(source))
    if len(header) != len(set(header)):
        raise ValueError("Duplicate Table A2 column names")
    missing = sorted(set(REQUIRED) - set(header))
    if missing:
        raise ValueError(f"Missing Table A2 columns: {', '.join(missing)}")
    with args.table_a2.open("rb") as source:
        source_hash = file_digest(source, "sha256").hexdigest()
    raw = pd.read_csv(args.table_a2, usecols=REQUIRED, dtype="string", keep_default_na=False)
    candidate, ledger, summary = prepare(raw)
    summary["source_sha256"] = source_hash
    summary["source_row_index"] = "zero-based CSV data record, excluding header"
    args.output_dir.mkdir(parents=True, exist_ok=False)
    candidate.to_parquet(args.output_dir / "entitlement_candidates.parquet", index=False)
    ledger.to_parquet(args.output_dir / "row_dispositions.parquet", index=False)
    (args.output_dir / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")


if __name__ == "__main__":
    main()
