"""Baseline: Cupertino against the other Santa Clara County jurisdictions.

No model. Plain counts and shares from Codex's cohort (read-only) and the RHNA progress files, so the
self-trained stall model can be compared against (and later layered on) a simple, explainable picture.

Reads:  data/processed/cohort_all.parquet, data/raw/rhna_progress_5.csv, data/raw/rhna_progress_6.csv
Writes: ml/baseline/cupertino_peers.json

Run after scripts/acquire.py and scripts/build_cohort.py:
    .venv/bin/python ml/baseline/cupertino_peers.py
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).with_name("cupertino_peers.json")
FOCUS = "CUPERTINO"

# The 15 cities plus unincorporated county that make up Santa Clara County (RHNA progress file spellings).
PEERS = [
    "CAMPBELL", "CUPERTINO", "GILROY", "LOS ALTOS", "LOS ALTOS HILLS", "LOS GATOS", "MILPITAS",
    "MONTE SERENO", "MORGAN HILL", "MOUNTAIN VIEW", "PALO ALTO", "SAN JOSE", "SANTA CLARA",
    "SANTA CLARA COUNTY", "SARATOGA", "SUNNYVALE",
]
# Lower-income deed-restricted homes per project, used for the statewide size check.
SIZE_BINS = [0, 19, 49, 99, 199, 499, 100_000]
SIZE_LABELS = ["1-19", "20-49", "50-99", "100-199", "200-499", "500+"]


def r(x, n=3):
    return None if pd.isna(x) else round(float(x), n)


def rhna_cycle(n):
    df = pd.read_csv(ROOT / f"data/raw/rhna_progress_{n}.csv")
    missing = sorted(set(PEERS) - set(df.Jurisdiction))
    if missing:
        raise SystemExit(f"rhna_progress_{n}.csv is missing {missing}")
    df = df[df.Jurisdiction.isin(PEERS)].copy()
    df["permitted"] = df["VLI UNITS"] + df["LI UNITS"]
    df["target"] = df["RHNA VLI"] + df["RHNA LI"]
    df["share"] = df.permitted / df.target
    df = df.sort_values("share", ascending=False).reset_index(drop=True)
    rows = [
        {"jurisdiction": j, "permitted": int(p), "target": int(t), "share": r(s)}
        for j, p, t, s in zip(df.Jurisdiction, df.permitted, df.target, df.share)
    ]
    rank = int(df.index[df.Jurisdiction == FOCUS][0]) + 1
    return {
        "planning_period": str(df["Planning Period"].iloc[0]),
        "measure": "very-low plus low income homes permitted (reported by the city) / assigned RHNA",
        "rows": rows,
        "focus_rank": rank,
        "of": len(rows),
        "peer_median_share": r(df.loc[df.Jurisdiction != FOCUS, "share"].median()),
    }


def projects(cohort):
    c = cohort[cohort.J.isin(PEERS)]
    out = []
    for j, g in c.groupby("J"):
        lab = g[g.primary]
        largest = int(g.li_dr_units.max())
        units = int(g.li_dr_units.sum())
        out.append({
            "jurisdiction": j,
            "approved_projects": int(len(g)),
            "approved_lower_income_homes": units,
            "largest_project_homes": largest,
            "largest_project_share": r(largest / units),
            "median_project_homes": r(g.li_dr_units.median(), 1),
            "density_bonus_share": r((g.DENSITY_BONUS_TOTAL > 0).mean()),
            "rental_share": r((g.TENURE == "Renter").mean()),
            "labelled_projects": int(len(lab)),
            "no_permit_730d_share": r(lab.stalled_hi.mean()) if len(lab) else None,
            "median_days_to_permit": r(g.days_to_permit_hi.median(), 0),
        })
    return sorted(out, key=lambda x: -x["approved_lower_income_homes"])


def size_check(cohort):
    p = cohort[cohort.primary & (cohort.UNIT_CAT == "5+")].copy()
    p["size"] = pd.cut(p.li_dr_units, SIZE_BINS, labels=SIZE_LABELS)
    g = p.groupby("size", observed=False).stalled_hi.agg(["size", "mean"])
    by_size = [{"lower_income_homes": str(k), "projects": int(v["size"]), "no_permit_730d_share": r(v["mean"])} for k, v in g.iterrows()]
    t = p.groupby("TENURE").stalled_hi.agg(["size", "mean"])
    by_tenure = [{"tenure": k, "projects": int(v["size"]), "no_permit_730d_share": r(v["mean"])} for k, v in t.iterrows()]
    return {"scope": "statewide, primary cohort, 5+ unit buildings", "by_size": by_size, "by_tenure": by_tenure}


def main():
    cohort = pd.read_parquet(ROOT / "data/processed/cohort_all.parquet")
    focus = cohort[cohort.J == FOCUS].sort_values("ent")
    peers = projects(cohort)
    result = {
        "schema_version": 1,
        "label_note": "No permit linked within 730 days in self-reported APR data. Includes permits never reported or matched; not confirmed stalling.",
        "focus": FOCUS,
        "peers": PEERS,
        "rhna": {"cycle5": rhna_cycle(5), "cycle6": rhna_cycle(6)},
        "projects_2018_2023": peers,
        "focus_projects": [
            {
                "entitled": str(row.ent)[:10],
                "address": row.STREET_ADDRESS,
                "unit_category": row.UNIT_CAT,
                "tenure": row.TENURE,
                "lower_income_homes": int(row.li_dr_units),
                "moderate_homes": int(row.MOD_INCOME_DR),
                "market_rate_homes": int(row.ABOVE_MOD_INCOME),
                "other_lower_income_homes": int(row.li_ndr_units),
                "density_bonus": bool(row.DENSITY_BONUS_TOTAL > 0),
                "no_permit_730d": bool(row.stalled_hi == 1),
            }
            for row in focus.itertuples()
        ],
        "statewide": size_check(cohort),
    }
    OUT.write_text(json.dumps(result, indent=2) + "\n")

    c6, c5 = result["rhna"]["cycle6"], result["rhna"]["cycle5"]
    f = next(x for x in peers if x["jurisdiction"] == FOCUS)
    print(f"wrote {OUT.relative_to(ROOT)}")
    print(f"cycle 6: {FOCUS} rank {c6['focus_rank']} of {c6['of']} (peer median {c6['peer_median_share']:.1%})")
    print(f"cycle 5: {FOCUS} rank {c5['focus_rank']} of {c5['of']} (peer median {c5['peer_median_share']:.1%})")
    print(f"{FOCUS}: largest project holds {f['largest_project_share']:.1%} of approved lower-income homes 2018-2023")


if __name__ == "__main__":
    main()
