"""Train the project-level 730-day model and export it for in-browser scoring.

Target (scripts/common.py): stalled = no linked building permit within 730 days of entitlement.
Features: entitlement-year row only (AGENTS.md leakage rules). No BP_*, CO_*, NOTES, tracking-id text.
Split: fit 2018-2021, pick C on 2022, report 2023 (model refit on 2018-2022 with that C).
Geographic holdout: fit without Santa Clara, score Santa Clara.
Outputs: reports/model_evaluation.json, api/exports/model.json (coefficients + bootstrap ensemble).
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score, accuracy_score, balanced_accuracy_score
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from common import HOLDOUT_COUNTY, PROCESSED, REPORTS  # noqa: E402

API = ROOT / "api" / "exports"
UNIT_CATS = ["SFD", "ADU", "2 to 4", "SFA", "MH"]  # baseline category: 5+
PRIOR_K = 20  # smoothing strength of the county prior
N_BOOT = 100
SEED = 7
NUM = ["log_li", "log_above_mod", "log_mod", "li_share", "density_bonus", "log_li_ndr", "county_prior_logit"]
FEATURES = ["owner"] + [f"cat_{c}" for c in UNIT_CATS] + NUM


def county_priors(df):
    g = df.stalled_hi.mean()
    s = df.groupby("county").stalled_hi.agg(["sum", "size"])
    return g, ((s["sum"] + PRIOR_K * g) / (s["size"] + PRIOR_K)).to_dict()


def logit(p):
    return np.log(p / (1 - p))


def design(df, g, priors):
    li, ab, mo = df.li_dr_units, df.ABOVE_MOD_INCOME, df.MOD_INCOME_DR
    x = pd.DataFrame(index=df.index)
    x["owner"] = (df.TENURE == "Owner").astype(float)
    for c in UNIT_CATS:
        x[f"cat_{c}"] = (df.UNIT_CAT == c).astype(float)
    x["log_li"] = np.log1p(li)
    x["log_above_mod"] = np.log1p(ab)
    x["log_mod"] = np.log1p(mo)
    x["li_share"] = li / (li + ab + mo).clip(lower=1)
    x["density_bonus"] = (df.DENSITY_BONUS_TOTAL.fillna(0) > 0).astype(float)
    x["log_li_ndr"] = np.log1p(df.li_ndr_units)
    x["county_prior_logit"] = df.county.map(lambda c: logit(priors.get(c, g)))
    return x[FEATURES]


def fit(df, C):
    g, priors = county_priors(df)
    x = design(df, g, priors)
    sc = StandardScaler().fit(x)
    m = LogisticRegression(C=C, max_iter=2000).fit(sc.transform(x), df.stalled_hi)
    return {"g": g, "priors": priors, "mean": sc.mean_, "scale": sc.scale_, "coef": m.coef_[0], "b": m.intercept_[0]}


def predict(model, df):
    x = design(df, model["g"], model["priors"]).to_numpy()
    z = ((x - model["mean"]) / model["scale"]) @ model["coef"] + model["b"]
    return 1 / (1 + np.exp(-z))


def metrics(y, p):
    y = np.asarray(y)
    out = {"n": int(len(y)), "stalled_share": round(float(y.mean()), 4)}
    if len(set(y)) == 2:
        out["auc"] = round(float(roc_auc_score(y, p)), 4)
        out["balanced_accuracy"] = round(float(balanced_accuracy_score(y, np.asarray(p) >= 0.5)), 4)
    out["accuracy"] = round(float(accuracy_score(y, np.asarray(p) >= 0.5)), 4)
    out["majority_accuracy"] = round(float(max(y.mean(), 1 - y.mean())), 4)
    out["brier"] = round(float(brier_score_loss(y, p)), 4)
    out["log_loss"] = round(float(log_loss(y, np.clip(p, 1e-6, 1 - 1e-6), labels=[0, 1])), 4)
    return out


def auc_ci(y, p, rng, n=500):
    y, p = np.asarray(y), np.asarray(p)
    vals = []
    for _ in range(n):
        i = rng.integers(0, len(y), len(y))
        if len(set(y[i])) == 2:
            vals.append(roc_auc_score(y[i], p[i]))
    return [round(float(np.percentile(vals, q)), 4) for q in (2.5, 97.5)]


def baselines(train, test):
    g = train.stalled_hi.mean()
    cat = train.groupby("UNIT_CAT").stalled_hi.mean()
    return {"global_rate": np.full(len(test), g), "unit_category_rate": test.UNIT_CAT.map(cat).fillna(g).to_numpy()}


def calibration(y, p, bins=5):
    d = pd.DataFrame({"y": np.asarray(y), "p": p})
    d["bin"] = pd.qcut(d.p, bins, duplicates="drop")
    agg = d.groupby("bin", observed=True).agg(p=("p", "mean"), y=("y", "mean"), n=("y", "size"))
    return [{"mean_predicted": round(float(r.p), 3), "observed": round(float(r.y), 3), "n": int(r.n)}
            for r in agg.itertuples()]


def main():
    df = pd.read_parquet(PROCESSED / "cohort_primary.parquet").reset_index(drop=True)
    rng = np.random.default_rng(SEED)
    tr, va, te = (df[df.ent_year <= 2021], df[df.ent_year == 2022], df[df.ent_year == 2023])

    grid = [0.01, 0.03, 0.1, 0.3, 1.0]
    val_ll = {C: log_loss(va.stalled_hi, predict(fit(tr, C), va)) for C in grid}
    C = min(val_ll, key=val_ll.get)

    dev = df[df.ent_year <= 2022]
    m = fit(dev, C)
    p_te = predict(m, te)
    result = {
        "target": "stalled = no linked building permit within 730 days of entitlement (self-reported APR data; includes unreported or unlinked permits)",
        "split": "fit 2018-2022 (C chosen on 2022), test 2023",
        "chosen_C": C, "validation_log_loss_by_C": {str(k): round(v, 4) for k, v in val_ll.items()},
        "test_2023": {"model": {**metrics(te.stalled_hi, p_te), "auc_95ci_bootstrap": auc_ci(te.stalled_hi, p_te, rng)},
                      **{k: metrics(te.stalled_hi, v) for k, v in baselines(dev, te).items()}},
        "calibration_test_2023": calibration(te.stalled_hi, p_te),
    }
    cat5 = te[te.UNIT_CAT == "5+"]
    la = te[te.J == "LOS ANGELES"]
    nla = te[te.J != "LOS ANGELES"]
    result["test_2023_by_slice"] = {
        "5+_units": metrics(cat5.stalled_hi, predict(m, cat5)),
        "los_angeles": metrics(la.stalled_hi, predict(m, la)) if len(la) else None,
        "excluding_los_angeles": metrics(nla.stalled_hi, predict(m, nla)),
    }
    # reporting-lag sensitivity: only jurisdictions that reported through 2025
    ok = te[te.obs_end >= pd.Timestamp("2025-12-31")]
    result["test_2023_reporting_lag_sensitivity"] = {"jurisdictions_reporting_through_2025": metrics(ok.stalled_hi, predict(m, ok))}

    sc_mask = df.county == HOLDOUT_COUNTY
    geo_train = df[~sc_mask & (df.ent_year <= 2022)]
    m_geo = fit(geo_train, C)
    sc = df[sc_mask]
    p_sc = predict(m_geo, sc)
    result["santa_clara_holdout"] = {
        "note": "model fit without Santa Clara County (entitled 2018-2022); scored on all Santa Clara events",
        "model": {**metrics(sc.stalled_hi, p_sc), "auc_95ci_bootstrap": auc_ci(sc.stalled_hi, p_sc, rng)},
        **{k: metrics(sc.stalled_hi, v) for k, v in baselines(geo_train, sc).items()},
        "by_unit_category": {c: metrics(g.stalled_hi, predict(m_geo, g)) for c, g in sc.groupby("UNIT_CAT") if len(g) >= 10},
    }

    # Export: final model on all labelled data; bootstrap refits give an interval.
    final = fit(df, C)
    boots = []
    for _ in range(N_BOOT):
        mb = fit(df.iloc[rng.integers(0, len(df), len(df))], C)
        # fold the scaler in so the browser evaluates raw features with one formula
        boots.append({"coef": (mb["coef"] / mb["scale"]).tolist(),
                      "b": float(mb["b"] - (mb["coef"] * mb["mean"] / mb["scale"]).sum())})
    result["training_n_final"] = int(len(df))
    result["unit_category_training_n"] = {k: int(v) for k, v in df.UNIT_CAT.value_counts().items()}

    export = {
        "provenance": "modeled",
        "label": result["target"],
        "outputs": "probability of NO linked permit within 730 days (stalled); the app shows 1 - p as chance a permit is linked",
        "features": FEATURES, "unit_categories": ["5+"] + UNIT_CATS,
        "standardize": {"mean": final["mean"].tolist(), "scale": final["scale"].tolist()},
        "coef": final["coef"].tolist(), "intercept": float(final["b"]),
        "bootstrap_raw": boots,
        "county_prior": {c: float(v) for c, v in sorted(final["priors"].items())},
        "global_stalled_rate": float(final["g"]),
        "training_n": int(len(df)),
        "test_2023_auc": result["test_2023"]["model"].get("auc"),
        "unit_category_training_n": result["unit_category_training_n"],
        # Python probabilities for a few real rows, so the browser scorer can be tested for parity.
        "parity_examples": [
            {"unit_category": r.UNIT_CAT, "owner": r.TENURE == "Owner", "li_units": float(r.li_dr_units),
             "above_mod_units": float(r.ABOVE_MOD_INCOME), "mod_units": float(r.MOD_INCOME_DR),
             "density_bonus": bool((r.DENSITY_BONUS_TOTAL or 0) > 0), "li_ndr_units": float(r.li_ndr_units),
             "county": r.county, "p_no_linked_permit": float(p)}
            for r, p in zip(df.head(25).itertuples(), predict(final, df.head(25)))
        ],
        "caveats": [
            "Label is 'no permit linked within 730 days in self-reported APR data', not confirmed stalling.",
            "Statewide model; Cupertino has 3 labelled events, so no Cupertino-specific accuracy is claimed.",
            "Associational only; not a permit decision tool.",
        ],
    }
    API.mkdir(parents=True, exist_ok=True)
    (API / "model.json").write_text(json.dumps(export))
    REPORTS.mkdir(exist_ok=True)
    (REPORTS / "model_evaluation.json").write_text(json.dumps(result, indent=2))
    print(json.dumps({k: result[k] for k in ("chosen_C", "test_2023", "test_2023_by_slice", "santa_clara_holdout")}, indent=1))


if __name__ == "__main__":
    main()
