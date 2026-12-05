"""Deterministic retrospective splits for an adjudicated HousingGap cohort."""
import argparse
from hashlib import file_digest, sha256
from io import BytesIO
import json
from pathlib import Path

import pandas as pd

from common import COHORT_END, COHORT_START, HOLDOUT_COUNTY, HORIZON_DAYS, TEST_YEAR, VAL_YEAR


PARTITIONS = ("train", "validation", "temporal_test", "geographic_test")
COLUMNS = [
    "event_id", "project_group_id", "county", "entitlement_date", "observation_end",
    "permit_date", "cohort_status", "label_status",
]


def build_splits(cohort: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """Return a label-free membership ledger and a separate aggregate audit."""
    if list(sorted(cohort.columns)) != sorted(COLUMNS):
        raise ValueError("Expected exactly the split-input schema")
    rows = cohort.copy()
    for col in ("event_id", "project_group_id", "county"):
        if not rows[col].map(lambda v: isinstance(v, str) and bool(v.strip())).all():
            raise ValueError(f"{col} requires nonempty strings")
        rows[col] = rows[col].str.strip()
    if not rows.event_id.is_unique:
        raise ValueError("event_id must be unique")
    rows["county"] = rows.county.str.upper().str.replace(r"\s+COUNTY$", "", regex=True)
    for col in ("entitlement_date", "observation_end", "permit_date"):
        parsed = pd.to_datetime(rows[col], format="%Y-%m-%d", errors="coerce")
        if (rows[col].notna() & parsed.isna()).any() or parsed.dt.tz is not None:
            raise ValueError(f"Invalid calendar date in {col}")
        if (parsed.notna() & parsed.ne(parsed.dt.normalize())).any():
            raise ValueError(f"Time of day is unsupported in {col}")
        rows[col] = parsed
    if not rows.entitlement_date.between(COHORT_START, COHORT_END).all():
        raise ValueError("Entitlement date outside the approved cohort")
    if not rows.cohort_status.isin(["eligible", "excluded"]).all():
        raise ValueError("Unknown preprocessing cohort status")
    if not rows.label_status.isin(["linked", "no_link", "unresolved", "right_censored"]).all():
        raise ValueError("Unknown adjudicated label status")

    eligible = rows.cohort_status.eq("eligible")
    deadline = rows.entitlement_date + pd.Timedelta(days=HORIZON_DAYS)
    in_window = rows.permit_date.between(rows.entitlement_date, deadline)
    positive = rows.label_status.eq("linked")
    negative = rows.label_status.eq("no_link")
    inconsistent = (positive & (~in_window | rows.observation_end.isna()
                                | rows.permit_date.gt(rows.observation_end))) | (negative & in_window)
    if (eligible & inconsistent).any():
        raise ValueError("Label disagrees with dated permit evidence")
    open_negative = negative & ~deadline.le(rows.observation_end)
    year = rows.entitlement_date.dt.year
    santa_clara = rows.county.eq(HOLDOUT_COUNTY)
    nominal = year.map(lambda y: 2 if y == TEST_YEAR else 1 if y == VAL_YEAR else 0)
    nominal = nominal.mask(santa_clara, 3)

    # Reserve the group even if its later or Santa Clara outcome is unresolved.
    group_priority = nominal.groupby(rows.project_group_id).transform("max")
    purged = nominal.lt(group_priority)
    disposition = pd.Series("included", index=rows.index, dtype="string")
    disposition.loc[~eligible] = "preprocessing_excluded"
    disposition.loc[eligible & rows.label_status.eq("unresolved")] = "unresolved"
    disposition.loc[eligible & (open_negative | rows.label_status.eq("right_censored"))] = "right_censored"
    disposition.loc[disposition.eq("included") & purged] = "group_reserved_in_higher_partition"
    partition = nominal.map(dict(enumerate(PARTITIONS))).where(disposition.eq("included"))

    manifest = pd.DataFrame({
        "event_id": rows.event_id, "project_group_id": rows.project_group_id,
        "partition": partition, "disposition": disposition,
    }).sort_values("event_id").reset_index(drop=True)
    retained = rows.assign(partition=partition, year=year).dropna(subset=["partition"])
    overlap = int(retained.groupby("project_group_id").partition.nunique().gt(1).sum())
    geo_violation = int((retained.partition.eq("geographic_test")
                         != retained.county.eq(HOLDOUT_COUNTY)).sum())
    if overlap or geo_violation:
        raise RuntimeError("Project or geographic holdout overlap")
    summary = {"input_events": len(rows), "group_overlap": overlap, "geography_violations": geo_violation,
               "dispositions": disposition.value_counts().to_dict(), "partitions": {}}
    for name in PARTITIONS:
        panel = retained.loc[retained.partition.eq(name)]
        summary["partitions"][name] = {
            "events": len(panel), "groups": panel.project_group_id.nunique(),
            "linked": int(panel.label_status.eq("linked").sum()),
            "no_link": int(panel.label_status.eq("no_link").sum()),
            "years": {str(y): int(n) for y, n in panel.year.value_counts().sort_index().items()},
        }
    return manifest, summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cohort", type=Path, help="Approved split-input parquet")
    parser.add_argument("release", type=Path, help="Approval receipt bound to the parquet SHA-256")
    parser.add_argument("output_dir", type=Path)
    args = parser.parse_args()
    # Parse the same bytes whose digest is approved.
    payload = args.cohort.read_bytes()
    digest = sha256(payload).hexdigest()
    release_bytes = args.release.read_bytes()
    release = json.loads(release_bytes)
    if release.get("decision") not in {"GO", "SYNTHETIC_TEST"} or release.get("cohort_sha256") != digest:
        parser.error("A matching approved release receipt or synthetic test receipt is required")
    manifest, summary = build_splits(pd.read_parquet(BytesIO(payload)))
    if any(not panel["events"] for panel in summary["partitions"].values()):
        parser.error("All four panels must contain eligible events")
    args.output_dir.mkdir(parents=True, exist_ok=False)
    membership = args.output_dir / "split_membership.csv"
    manifest.to_csv(membership, index=False, lineterminator="\n")
    with membership.open("rb") as handle:
        manifest_hash = file_digest(handle, "sha256").hexdigest()
    summary.update(policy="housinggap_retrospective_v1", cohort_sha256=digest,
                   release_sha256=sha256(release_bytes).hexdigest(), membership_sha256=manifest_hash,
                   release_decision=release["decision"])
    (args.output_dir / "split_audit.json").write_text(json.dumps(summary, indent=2, sort_keys=True) + "\n")


if __name__ == "__main__":
    main()
