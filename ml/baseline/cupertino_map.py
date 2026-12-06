"""Every Cupertino housing record in the HCD APR Table A2 (2018-2025), one point per address, for the map.

No model here: the browser scores affordable records with api/exports/model.json.
Privacy: records with fewer than 5 homes show only the street name and a location rounded to about 100 m.

Reads:  data/raw/tablea2.csv
Writes: ml/baseline/cupertino_map.json
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).with_name("cupertino_map.json")
LI = ["ACUTELY_LOW_INCOME_DR", "EXTREMELY_LOW_INCOME_DR", "VLOW_INCOME_DR", "LOW_INCOME_DR"]
LI_NDR = [c.replace("_DR", "_NDR") for c in LI]
ALL = LI + LI_NDR + ["MOD_INCOME_DR", "MOD_INCOME_NDR", "ABOVE_MOD_INCOME"]


def total(df, prefix=""):
    return df[[prefix + c for c in ALL]].fillna(0).sum(axis=1)


def main():
    a = pd.read_csv(ROOT / "data/raw/tablea2.csv", low_memory=False)
    c = a[a.JURIS_NAME.str.upper().str.strip() == "CUPERTINO"].copy()
    c["key"] = c.STREET_ADDRESS.str.upper().str.replace(r"[^A-Z0-9 ]", "", regex=True).str.strip()
    for col in ["ENT_APPROVE_DT1", "BP_ISSUE_DT1", "CO_ISSUE_DT1"]:
        c[col] = pd.to_datetime(c[col], errors="coerce")
    c["homes"] = pd.concat([total(c), total(c, "BP_"), total(c, "CO_")], axis=1).max(axis=1)
    c["li"] = c[LI].fillna(0).sum(axis=1)
    c["li_ndr"] = c[LI_NDR].fillna(0).sum(axis=1)

    out = []
    for key, g in c.groupby("key"):
        g = g.sort_values("YEAR")
        # Describe the project by its main record (most homes, affordable rows first), not by whichever year came last.
        main = g.sort_values(["li", "homes"], ascending=False).iloc[0]
        homes = int(g.homes.max())
        small = homes < 5
        ent, bp, co = g.ENT_APPROVE_DT1.min(), g.BP_ISSUE_DT1.min(), g.CO_ISSUE_DT1.min()
        status = "built" if pd.notna(co) else "permitted" if pd.notna(bp) else "approved" if pd.notna(ent) else "other"
        # Prefer the state's standardised address ("10183 Bret Ave, Cupertino, California, 95014") for clean labels.
        std = next((str(x) for x in g.STD_ADDRESS if isinstance(x, str) and x.strip()), "")
        first = std.split(",")[0].strip() if std else str(main.STREET_ADDRESS).strip().rstrip(".")
        street = " ".join(w for w in first.split() if not w[0].isdigit()) or first
        lat, lon = float(g.LATITUDE.dropna().iloc[0]), float(g.LONGITUDE.dropna().iloc[0])
        out.append({
            "id": f"c{len(out)}",
            "label": (street if small else first).title(),
            "lat": round(lat, 3) if small else round(lat, 5),
            "lon": round(lon, 3) if small else round(lon, 5),
            "unit_category": main.UNIT_CAT,
            "tenure": main.TENURE if isinstance(main.TENURE, str) else None,
            "homes": homes,
            "affordable": int(g.li.max()),
            "other_lower_income": int(g.li_ndr.max()),
            "moderate": int(g.MOD_INCOME_DR.fillna(0).max()),
            "market_rate": int(g.ABOVE_MOD_INCOME.fillna(0).max()),
            "density_bonus": bool(g.DENSITY_BONUS_TOTAL.fillna(0).max() > 0),
            "status": status,
            "approved": None if pd.isna(ent) else str(ent.date()),
            "permit": None if pd.isna(bp) else str(bp.date()),
            "built": None if pd.isna(co) else str(co.date()),
            "years_reported": [int(g.YEAR.min()), int(g.YEAR.max())],
        })
    result = {
        "schema_version": 1,
        "source": "HCD Annual Progress Reports, Table A2, City of Cupertino rows, reporting years 2018-2025",
        "privacy": "Records with fewer than 5 homes show the street name only and a location rounded to about 100 m.",
        "records": out,
    }
    OUT.write_text(json.dumps(result) + "\n")
    s = pd.Series([r["status"] for r in out]).value_counts().to_dict()
    print(f"wrote {OUT.relative_to(ROOT)}: {len(out)} places, {s}, affordable={sum(r['affordable'] > 0 for r in out)}")


if __name__ == "__main__":
    main()
