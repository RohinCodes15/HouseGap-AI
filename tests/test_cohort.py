import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_cohort import build_cohort  # noqa: E402


def row(j, year, tid, apn, ent=None, bp=None, li=0):
    return {"J": j, "YEAR": year, "tid": tid, "addr": None, "APN": apn, "li_dr_units": li,
            "ENT_APPROVE_DT1": pd.Timestamp(ent) if ent else pd.NaT,
            "BP_ISSUE_DT1": pd.Timestamp(bp) if bp else pd.NaT}


def test_permit_linked_by_apn_when_tracking_id_changes_stage():
    a2 = pd.DataFrame([
        row("X", 2020, "PL1", "111-22-333", ent="2020-03-01", li=10),
        row("X", 2021, "BLD9", "111-22-333", bp="2021-02-01"),
        row("X", 2025, "PL0", "999", ent="2018-01-01"),  # sets obs_end 2025
    ])
    cohort, _ = build_cohort(a2)
    e = cohort.iloc[0]
    assert e.stalled_hi == 0 and e.observable_hi


def test_unresolved_with_closed_window_is_stalled_and_open_window_is_censored():
    a2 = pd.DataFrame([
        row("X", 2019, "A", "1", ent="2019-01-01", li=5),   # window closed -> stalled
        row("X", 2023, "B", "2", ent="2023-12-01", li=5),   # window ends 2025-12 > obs_end 2024 -> censored
        row("X", 2024, "C", "3"),
    ])
    cohort, _ = build_cohort(a2.sort_values("YEAR"))
    by = cohort.set_index("tid")
    assert by.loc["A", "stalled_hi"] == 1 and by.loc["A", "observable_hi"]
    assert not by.loc["B", "observable_hi"]


def test_permit_before_entitlement_is_not_linked():
    a2 = pd.DataFrame([
        row("X", 2018, "OLD", "7", bp="2018-01-01"),
        row("X", 2021, "NEW", "7", ent="2021-01-01", li=5),
        row("X", 2025, "Z", "8"),
    ])
    cohort, _ = build_cohort(a2)
    assert cohort.iloc[0].stalled_hi == 1
