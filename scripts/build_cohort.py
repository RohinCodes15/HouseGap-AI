"""Build the labelled entitlement cohort from HCD APR Table A2 (linkage v2).

Unit of analysis: one entitlement event with deed-restricted lower-income (DR LI) units.
Label `stalled` = no building permit within HORIZON_DAYS of entitlement.

Permit linkage: A2 rows are per reporting year and tracking IDs change by stage, so a permit is
linked by (jurisdiction, tracking id) or (jurisdiction, any APN, leading zeros stripped).
House-number+street is a low-confidence tier used only for sensitivity (`*_lo`).
A permit row is credited to at most one entitlement: the nearest preceding one on the same key,
and never to an entitlement earlier than the permit row's own entitlement date.

Censoring: no linked permit and window not fully observed -> EXCLUDED, never negative.
Primary cohort (`primary`) additionally requires (a) a reporting row in the entitlement year, so
events are not selected on a later row existing, and (b) a jurisdiction that is not a suspected
permit non-reporter (>= MIN_EVENTS_FOR_REPORTING_CHECK events and zero linked permits).
"""
import json
import re

import pandas as pd
from common import (COHORT_END, COHORT_START, HORIZON_DAYS, LOWER_INCOME_DR, LOWER_INCOME_NDR,
                    PROCESSED, RAW, REPORTS, norm_apn_list, norm_id)

DATES = ["ENT_APPROVE_DT1", "BP_ISSUE_DT1", "CO_ISSUE_DT1"]
USECOLS = (["JURIS_NAME", "CNTY_NAME", "YEAR", "APN", "STREET_ADDRESS", "STD_ADDRESS",
            "JURS_TRACKING_ID", "UNIT_CAT", "TENURE", "MOD_INCOME_DR", "MOD_INCOME_NDR",
            "ABOVE_MOD_INCOME", "DENSITY_BONUS_TOTAL", "LATITUDE", "LONGITUDE"]
           + DATES + LOWER_INCOME_DR + LOWER_INCOME_NDR)
VALID_MIN, VALID_MAX = pd.Timestamp("2000-01-01"), pd.Timestamp("2026-12-31")
MIN_EVENTS_FOR_REPORTING_CHECK = 5
DIRECTIONALS = {"N", "S", "E", "W", "NORTH", "SOUTH", "EAST", "WEST"}


def house_street_key(address):
    """'10123 N. Wolfe Rd.' -> '10123|WOLFE'. NA when there is no leading house number."""
    if not isinstance(address, str):
        return pd.NA
    tokens = re.findall(r"[A-Z0-9]+", address.upper())
    if len(tokens) < 2 or not tokens[0].isdigit():
        return pd.NA
    street = next((t for t in tokens[1:] if t not in DIRECTIONALS), None)
    return f"{tokens[0].lstrip('0')}|{street}" if street else pd.NA


def load_a2():
    d = pd.read_csv(RAW / "tablea2.csv", usecols=USECOLS, low_memory=False)
    d["J"] = d.JURIS_NAME.str.upper().str.strip()
    d["county"] = d.CNTY_NAME.str.upper().str.strip()
    d["YEAR"] = pd.to_numeric(d.YEAR, errors="coerce")
    d["tid"] = norm_id(d.JURS_TRACKING_ID)
    d["addr"] = d.STREET_ADDRESS.apply(house_street_key).astype("string")
    for c in DATES:
        d[c] = pd.to_datetime(d[c], errors="coerce")
    num = LOWER_INCOME_DR + LOWER_INCOME_NDR + ["MOD_INCOME_DR", "MOD_INCOME_NDR", "ABOVE_MOD_INCOME"]
    d[num] = d[num].apply(pd.to_numeric, errors="coerce").fillna(0)
    d["li_dr_units"] = d[LOWER_INCOME_DR].sum(axis=1)
    d["li_ndr_units"] = d[LOWER_INCOME_NDR].sum(axis=1)
    return d


def explode_apns(df):
    return df.assign(apn=norm_apn_list(df.APN)).explode("apn").dropna(subset=["apn"])


def _pairs(cohort, bp_rows, keys, tier):
    """All (event, permit row) pairs sharing `keys`, permit on/after entitlement and not
    belonging to a later entitlement of its own."""
    c = cohort[["event_id", "ent"] + keys].dropna(subset=keys)
    m = c.merge(bp_rows[keys + ["bp", "bp_row", "row_ent"]], on=keys)
    m = m[(m.bp >= m.ent) & (m.row_ent.isna() | (m.row_ent <= m.ent))]
    return m[["event_id", "ent", "bp", "bp_row"]].assign(tier=tier)


def _credit_once(pairs):
    """Each permit row is credited to the nearest preceding entitlement only."""
    return pairs.sort_values("ent").drop_duplicates(["bp_row", "tier"], keep="last")


def _first(pairs, event_ids, tiers):
    s = pairs[pairs.tier.isin(tiers)].groupby("event_id").bp.min()
    return pd.to_datetime(s.reindex(event_ids).to_numpy())  # empty tier must still be datetime


def build_cohort(a2):
    excl = {}
    ent = a2[a2.ENT_APPROVE_DT1.notna() & (a2.li_dr_units > 0)].copy()
    excl["dr_li_entitlement_rows"] = len(ent)
    bad = ~ent.ENT_APPROVE_DT1.between(VALID_MIN, VALID_MAX)
    excl["invalid_entitlement_date"] = int(bad.sum())
    ent = ent[~bad]
    inwin = ent.ENT_APPROVE_DT1.between(COHORT_START, COHORT_END)
    excl["entitled_outside_2018_2023"] = int((~inwin).sum())
    ent = ent[inwin].rename(columns={"ENT_APPROVE_DT1": "ent"})
    ent["apn_key"] = norm_apn_list(ent.APN).apply("|".join)
    ent["dedup_key"] = ent.apn_key.where(ent.apn_key != "", ent.tid.fillna(ent.addr).fillna("?"))
    before = len(ent)
    ent = ent.sort_values(["ent", "YEAR"]).drop_duplicates(["J", "dedup_key", "ent"]).reset_index(drop=True)
    excl["duplicate_entitlement_rows_removed"] = before - len(ent)
    ent["event_id"] = ent.index
    ent["ent_year"] = ent.ent.dt.year
    ent["in_year_row"] = ent.YEAR == ent.ent_year

    bp = a2[a2.BP_ISSUE_DT1.between(VALID_MIN, VALID_MAX)].rename(columns={"BP_ISSUE_DT1": "bp"})
    bp = bp.assign(bp_row=bp.index, row_ent=bp.ENT_APPROVE_DT1)
    excl["invalid_permit_dates_dropped"] = int(a2.BP_ISSUE_DT1.notna().sum() - len(bp))
    hi = pd.concat([
        _pairs(ent, bp, ["J", "tid"], "tid"),
        _pairs(explode_apns(ent), explode_apns(bp), ["J", "apn"], "apn"),
    ])
    lo = pd.concat([hi, _pairs(ent, bp, ["J", "addr"], "addr")])
    hi, lo = _credit_once(hi), _credit_once(lo)
    for name in ("tid", "apn"):
        ent[f"bp_{name}"] = _first(hi, ent.event_id, [name])
    ent["bp_addr"] = _first(lo, ent.event_id, ["addr"])
    ent["bp_hi"] = _first(hi, ent.event_id, ["tid", "apn"])
    ent["bp_lo"] = _first(lo, ent.event_id, ["tid", "apn", "addr"])
    ent["obs_end"] = ent.J.map(a2.groupby("J").YEAR.max()).pipe(
        lambda y: pd.to_datetime(y.astype(int).astype(str) + "-12-31"))

    horizon = pd.Timedelta(days=HORIZON_DAYS)
    window_closed = ent.ent + horizon <= ent.obs_end
    for tag in ("hi", "lo"):
        got = ent[f"bp_{tag}"] - ent.ent <= horizon
        ent[f"observable_{tag}"] = got | window_closed
        ent[f"stalled_{tag}"] = (~got).astype(int)
    ent["days_to_permit_hi"] = (ent.bp_hi - ent.ent).dt.days

    per_j = ent.groupby("J").agg(n=("event_id", "size"), linked=("bp_hi", lambda s: s.notna().sum()))
    suspect = per_j[(per_j.n >= MIN_EVENTS_FOR_REPORTING_CHECK) & (per_j.linked == 0)].index
    ent["suspect_nonreporter"] = ent.J.isin(suspect)
    ent["primary"] = ent.observable_hi & ent.in_year_row & ~ent.suspect_nonreporter
    excl["censored_excluded_hi"] = int((~ent.observable_hi).sum())
    excl["not_in_entitlement_year_row"] = int((~ent.in_year_row).sum())
    excl["suspect_nonreporting_jurisdictions"] = int(len(suspect))
    excl["suspect_nonreporting_events"] = int(ent.suspect_nonreporter.sum())
    return ent, excl


def main():
    a2 = load_a2()
    cohort, excl = build_cohort(a2)
    primary = cohort[cohort.primary]
    summary = {**excl, "events_total": len(cohort), "events_primary": len(primary)}
    PROCESSED.mkdir(parents=True, exist_ok=True)
    cohort.to_parquet(PROCESSED / "cohort_all.parquet")
    primary.to_parquet(PROCESSED / "cohort_primary.parquet")
    REPORTS.mkdir(exist_ok=True)
    (REPORTS / "cohort_build.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
