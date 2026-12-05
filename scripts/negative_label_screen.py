"""APR-only screen of primary negative labels (C03 protocol, reports/audit_negative_labels.md).

Classifies each primary event with no linked permit into one evidence verdict. It does not
establish true nonconversion: verdicts only say whether the pinned APR contains evidence that
could change the label. Reads raw permit columns for screening only; none reach the feature matrix.
"""
from collections import defaultdict
import re

import pandas as pd
from common import HORIZON_DAYS, norm_apn_list, norm_id

RAW_COLUMNS = [
    "JURIS_NAME", "YEAR", "APN", "PRIOR_APN", "JURS_TRACKING_ID", "STREET_ADDRESS", "STD_ADDRESS",
    "ENT_APPROVE_DT1", "BP_ISSUE_DT1", "CO_ISSUE_DT1", "UNIT_CAT",
    "BP_VLOW_INCOME_DR", "BP_LOW_INCOME_DR", "BP_ACUTELY_LOW_INCOME_DR", "BP_EXTREMELY_LOW_INCOME_DR",
    "BP_MOD_INCOME_DR", "BP_MOD_INCOME_NDR", "BP_ABOVE_MOD_INCOME", "BP_ACUTELY_LOW_INCOME_NDR",
    "BP_EXTREMELY_LOW_INCOME_NDR", "BP_VLOW_INCOME_NDR", "BP_LOW_INCOME_NDR",
]
LATEST_VALID_PERMIT = pd.Timestamp("2026-12-31")
VERDICTS = ("APR-confirmed missed", "Ambiguous dated candidate", "Unresolved permit timing",
            "APR-supported negative", "Unresolved coverage")


def load_raw(path) -> pd.DataFrame:
    a = pd.read_csv(path, usecols=RAW_COLUMNS, low_memory=False)
    a["J"] = a.JURIS_NAME.str.upper().str.strip()
    a["id"] = norm_id(a.JURS_TRACKING_ID)
    for col in ("ENT_APPROVE_DT1", "BP_ISSUE_DT1", "CO_ISSUE_DT1"):
        a[col] = pd.to_datetime(a[col], errors="coerce")
    a["units"] = a.filter(regex=r"^BP_.*INCOME").apply(pd.to_numeric, errors="coerce").sum(axis=1)
    return a


def _text_key(value) -> str:
    return " ".join(re.findall(r"[A-Z0-9]+", value.upper())) if isinstance(value, str) else ""


def _addresses(row) -> set:
    return {key for value in (row.STREET_ADDRESS, row.STD_ADDRESS)
            if (key := _text_key(value)) and re.match(r"^\d+ \w", key)}


def _keymap(frame: pd.DataFrame, include_prior: bool = False):
    parcel = norm_apn_list(frame.APN)
    prior = norm_apn_list(frame.PRIOR_APN) if include_prior else pd.Series([[]] * len(frame), index=frame.index)
    for row, par, prev in zip(frame.itertuples(), parcel, prior):
        keys = {(row.J, "parcel", k) for k in par + prev} | {(row.J, "addr", k) for k in _addresses(row)}
        yield row, keys | ({(row.J, "id", row.id)} if pd.notna(row.id) else set())


def _match_rows(raw: pd.DataFrame, events: list) -> dict:
    index = defaultdict(list)
    for event, keys in events:
        for key in keys:
            index[key].append(event.event_id)
    matches = defaultdict(dict)
    for row, keys in _keymap(raw, include_prior=True):
        for key in keys & index.keys():
            for event_id in index[key]:
                matches[event_id].setdefault(row.Index, [row, set()])[1].add(key[1])
    return matches


def _classify(event, evidence) -> str:
    end = event.ent + pd.Timedelta(days=HORIZON_DAYS)
    dated, corroborated, undated, followup, late = False, False, False, False, False
    for row, signals in evidence.values():
        same_date = row.ENT_APPROVE_DT1 == event.ent
        compatible = pd.isna(row.ENT_APPROVE_DT1) or same_date
        strong = compatible and row.UNIT_CAT == event.UNIT_CAT and (
            (same_date and len(signals) >= 2) or signals == {"addr", "id", "parcel"})
        if pd.notna(row.BP_ISSUE_DT1):
            day = (row.BP_ISSUE_DT1 - event.ent).days
            if 0 <= day <= HORIZON_DAYS:
                dated = True
                corroborated |= strong and row.BP_ISSUE_DT1.year <= row.YEAR
            late |= day > HORIZON_DAYS and strong and row.BP_ISSUE_DT1 <= LATEST_VALID_PERMIT
        elif compatible and (row.units > 0 or (
                pd.notna(row.CO_ISSUE_DT1) and event.ent <= row.CO_ISSUE_DT1 <= end)):
            undated = True
        followup |= row.YEAR >= end.year and ((same_date and bool(signals & {"id", "parcel"})) or strong)
    if dated:
        return "APR-confirmed missed" if corroborated else "Ambiguous dated candidate"
    if undated:
        return "Unresolved permit timing"
    return "APR-supported negative" if (late or followup) else "Unresolved coverage"


def screen(raw: pd.DataFrame, primary_negatives: pd.DataFrame) -> pd.DataFrame:
    """Return event_id and verdict for every row of `primary_negatives` (needs J, tid, APN, STREET_ADDRESS,
    STD_ADDRESS, ent, UNIT_CAT, event_id)."""
    frame = primary_negatives.assign(id=primary_negatives.tid)
    events = list(_keymap(frame))
    matches = _match_rows(raw, events)
    verdicts = {event.event_id: _classify(event, matches[event.event_id]) for event, _ in events}
    return pd.DataFrame({"event_id": list(verdicts), "negative_screen_verdict": list(verdicts.values())})
