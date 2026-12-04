"""Feasibility metrics: data quality, linkage rates, sample sizes, class balance, GO/NO-GO checks."""
import json
import pandas as pd
from build_cohort import build_cohort, load_a2
from common import (HOLDOUT_COUNTY, HORIZON_DAYS, RAW, REPORTS, TEST_YEAR, THRESHOLDS, PROCESSED,
                    LOWER_INCOME_DR, LOWER_INCOME_NDR, norm_apn_list, norm_id)

CUP = "CUPERTINO"


def profile(df, name, id_cols):
    return {
        "rows": len(df), "years": sorted(df.YEAR.dropna().astype(int).unique().tolist()),
        "jurisdictions": int(df.J.nunique()), "cupertino_rows": int((df.J == CUP).sum()),
        "missing_share": {c: round(float(df[c].isna().mean()), 4) for c in id_cols},
        "exact_duplicate_rows": int(df.drop(columns=["apn_list"], errors="ignore").duplicated().sum()),
    }


def table_a_match(a, a2):
    """Application (Table A) -> pipeline (Table A2) match rates among approved projects."""
    a = a.assign(approved=pd.to_numeric(a.TOT_APPROVED_UNITS, errors="coerce").fillna(0))
    appr = a[a.approved > 0].copy()
    appr["li_dr"] = appr[LOWER_INCOME_DR].apply(pd.to_numeric, errors="coerce").fillna(0).sum(axis=1)
    a2_tid = a2.dropna(subset=["tid"])
    tid_keys = set(zip(a2_tid.J, a2_tid.tid))
    a2_apn = explode(a2, "J", "apn")
    apn_keys = set(zip(a2_apn.J, a2_apn.apn))
    appr["m_tid"] = [(j, t) in tid_keys for j, t in zip(appr.J, appr.tid)]
    ex = explode(appr.reset_index(), "J", "apn", keep="index")
    ex["hit"] = [(j, p) in apn_keys for j, p in zip(ex.J, ex.apn)]
    appr["m_apn"] = appr.index.map(ex.groupby("index").hit.any()).fillna(False).astype(bool)
    appr["m_any"] = appr.m_tid | appr.m_apn

    def rates(x):
        return {"n": len(x), "tid": round(float(x.m_tid.mean()), 3), "apn": round(float(x.m_apn.mean()), 3),
                "either": round(float(x.m_any.mean()), 3)} if len(x) else {"n": 0}
    return {"all_approved": rates(appr), "dr_lower_income": rates(appr[appr.li_dr > 0]),
            "cupertino": rates(appr[appr.J == CUP])}


def explode(df, j, col, keep=None):
    cols = [j, "APN"] + ([keep] if keep else [])
    x = df[cols].assign(apn=norm_apn_list(df.APN)).explode("apn").dropna(subset=["apn"])
    return x.drop(columns="APN")


def load_a():
    a = pd.read_csv(RAW / "tablea.csv", low_memory=False)
    a["J"] = a.JURIS_NAME.str.upper().str.strip()
    a["YEAR"] = pd.to_numeric(a.YEAR, errors="coerce")
    a["tid"] = norm_id(a.JURS_TRACKING_ID)
    return a


def cohort_stats(all_, lab, a2):
    out = {"events_total": len(all_), "events_labelled": len(lab),
           "stalled_share_primary": round(float(lab.stalled_hi.mean()), 4),
           "events_labelled_before_in_year_and_reporter_filters": int(all_.observable_hi.sum())}
    for tag in ("hi", "lo"):
        s = all_[all_[f"observable_{tag}"]]
        out[f"stalled_share_{tag}"] = round(float(s[f"stalled_{tag}"].mean()), 4)
    out["permit_resolved_share"] = {
        "own_tracking_id_only": round(float(all_.bp_tid.notna().mean()), 3),
        "apn_tier": round(float(all_.bp_apn.notna().mean()), 3),
        "hi_union": round(float(all_.bp_hi.notna().mean()), 3),
        "lo_union_with_address": round(float(all_.bp_lo.notna().mean()), 3)}
    out["by_entitlement_year"] = lab.groupby("ent_year").agg(
        n=("event_id", "size"), stalled=("stalled_hi", "mean")).round(3).reset_index().to_dict("records")
    out["by_unit_cat"] = lab.groupby("UNIT_CAT").agg(
        n=("event_id", "size"), stalled=("stalled_hi", "mean"), units=("li_dr_units", "sum")).round(3).reset_index().to_dict("records")
    out["median_days_to_permit_resolved"] = float(lab.days_to_permit_hi.median())
    per_j = lab.groupby("J").size()
    out["jurisdictions_with_labelled"] = int(per_j.size)
    out["jurisdictions_with_3plus"] = int((per_j >= 3).sum())
    out["test_year_projects"] = int((lab.ent_year == TEST_YEAR).sum())
    out["holdout_county_projects"] = int((lab.county == HOLDOUT_COUNTY).sum())
    out["holdout_county_stalled_share"] = round(float(lab[lab.county == HOLDOUT_COUNTY].stalled_hi.mean()), 3)
    cup = lab[lab.J == CUP]
    cols = ["ent", "UNIT_CAT", "li_dr_units", "bp_hi", "stalled_hi", "days_to_permit_hi"]
    out["cupertino"] = json.loads(cup[cols].to_json(orient="records", date_format="iso"))
    # Reporting-compliance sensitivity: jurisdictions that never report any permit date
    bp_j = a2.groupby("J").BP_ISSUE_DT1.apply(lambda s: s.notna().any())
    out["jurisdictions_never_reporting_permit_dates"] = int((~bp_j).sum())
    comp = lab[lab.J.map(bp_j).fillna(False)]
    out["stalled_share_reporting_jurisdictions_only"] = round(float(comp.stalled_hi.mean()), 4)
    out["units_weighted_stalled_share"] = round(float((lab.stalled_hi * lab.li_dr_units).sum() / lab.li_dr_units.sum()), 4)
    # imputed non-deed-restricted lower-income units (kept OUT of target)
    nd = a2[(a2.ENT_APPROVE_DT1.notna()) & (a2.li_dr_units == 0) & (a2.li_ndr_units > 0)]
    out["ndr_only_lower_income_entitlements_excluded"] = {
        "rows": len(nd), "adu_share": round(float((nd.UNIT_CAT == "ADU").mean()), 3)}
    return out


def rhna_alt():
    r5 = pd.read_csv(RAW / "rhna_progress_5.csv")
    r6 = pd.read_csv(RAW / "rhna_progress_6.csv")
    li = (r5["VLI %"].ge(1)) & (r5["LI %"].ge(1))
    cup5 = r5[r5.Jurisdiction.str.upper() == CUP].iloc[0].to_dict()
    cup6 = r6[r6.Jurisdiction.str.upper() == CUP].iloc[0].to_dict()
    return {"cycle5_jurisdictions": len(r5), "cycle5_met_both_VLI_and_LI_share": round(float(li.mean()), 3),
            "cycle5_met_VLI_share": round(float(r5["VLI %"].ge(1).mean()), 3),
            "cupertino_cycle5": cup5, "cupertino_cycle6": cup6}


def main():
    a2 = load_a2()
    a2["apn_list"] = None
    all_, excl = build_cohort(a2)
    lab = all_[all_.primary]
    a = load_a()
    report = {
        "table_a": profile(a, "A", ["tid", "APN", "STREET_ADDRESS", "APP_SUBMIT_DT", "LATITUDE"]),
        "table_a2": profile(a2, "A2", ["tid", "APN", "STREET_ADDRESS", "ENT_APPROVE_DT1", "BP_ISSUE_DT1", "LATITUDE"]),
        "a_to_a2_match": table_a_match(a, a2),
        "cohort_build": excl,
        "cohort": cohort_stats(all_, lab, a2),
        "rhna_jurisdiction_level_alternative": rhna_alt(),
    }
    c = report["cohort"]
    stalled = c["stalled_share_primary"]
    minority = min(stalled, 1 - stalled)
    checks = {
        "min_labeled_projects": c["events_labelled"] >= THRESHOLDS["min_labeled_projects"],
        "min_minority_class_share": minority >= THRESHOLDS["min_minority_class_share"],
        "min_jurisdictions_with_3plus": c["jurisdictions_with_3plus"] >= THRESHOLDS["min_jurisdictions_with_3plus"],
        "min_test_year_projects": c["test_year_projects"] >= THRESHOLDS["min_test_year_projects"],
        "min_holdout_county_projects": c["holdout_county_projects"] >= THRESHOLDS["min_holdout_county_projects"],
        "min_linkage_precision_audit": None,  # filled by independent audit (reports/linkage_audit_sample.csv)
    }
    report["go_no_go_checks"] = {"thresholds": THRESHOLDS, "pass": checks}
    REPORTS.mkdir(exist_ok=True)
    (REPORTS / "feasibility_metrics.json").write_text(json.dumps(report, indent=2, default=str))
    audit_cols = ["J", "STREET_ADDRESS", "APN", "JURS_TRACKING_ID", "ent", "bp_hi", "bp_tid", "bp_apn"]
    lab[lab.bp_hi.notna()].sample(60, random_state=7)[audit_cols].to_csv(
        REPORTS / "linkage_audit_sample.csv", index=False)
    print(json.dumps(report, indent=2, default=str))


if __name__ == "__main__":
    main()
