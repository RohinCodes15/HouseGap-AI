"""Entitlement-time calendar features for the APR permit-link target."""
from dataclasses import dataclass

import pandas as pd


DATE_COLUMN = "ENT_APPROVE_DT1"
FEATURE_PROVENANCE = {
    "entitlement_year": (DATE_COLUMN, "Calendar year of recorded entitlement approval"),
    "approval_date_missing": (DATE_COLUMN, "Unavailable approval date indicator"),
    "approval_month_*": (DATE_COLUMN, "Calendar month of recorded entitlement approval"),
}


def _approval_dates(rows: pd.DataFrame) -> pd.Series:
    if list(rows.columns) != [DATE_COLUMN]:
        raise ValueError(f"Feature input must contain only {DATE_COLUMN}")
    if not rows.index.is_unique or rows.index.hasnans:
        raise ValueError("Feature rows require unique, non-null event IDs")
    raw = rows[DATE_COLUMN]
    if pd.api.types.is_datetime64_any_dtype(raw.dtype):
        if raw.dt.tz is not None or (raw.notna() & raw.ne(raw.dt.normalize())).any():
            raise ValueError(f"{DATE_COLUMN} must contain calendar dates")
        return raw
    if pd.api.types.is_numeric_dtype(raw.dtype) and raw.notna().any():
        raise ValueError(f"{DATE_COLUMN} requires ISO dates")
    values = raw.astype("string").str.strip().replace("", pd.NA)
    iso = values.str.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", na=False)
    dates = pd.to_datetime(values.where(iso), format="%Y-%m-%d", errors="coerce")
    if (values.notna() & dates.isna()).any():
        raise ValueError(f"{DATE_COLUMN} requires valid ISO dates")
    return dates


@dataclass(frozen=True)
class EntitlementFeatures:
    """Frozen statistics and category vocabulary for a single training fold."""
    median_year: float
    months: tuple[int, ...]

    @classmethod
    def fit_training(cls, rows: pd.DataFrame, *, training_ids: pd.Index) -> "EntitlementFeatures":
        """Fit on the exact event membership of the caller's locked training fold."""
        dates = _approval_dates(rows)
        if (training_ids.hasnans or not training_ids.is_unique
                or len(rows) != len(training_ids) or not rows.index.isin(training_ids).all()):
            raise ValueError("Feature fit rows must match the locked training IDs exactly")
        observed = dates.dropna()
        if observed.empty:
            raise ValueError("Training fold needs at least one observed approval date")
        return cls(float(observed.dt.year.median()), tuple(sorted(int(m) for m in observed.dt.month.unique())))

    def transform(self, rows: pd.DataFrame) -> pd.DataFrame:
        dates = _approval_dates(rows)
        month = dates.dt.month
        result = pd.DataFrame(index=rows.index)
        result["entitlement_year"] = dates.dt.year.astype("float64").fillna(self.median_year)
        result["approval_date_missing"] = dates.isna().astype("uint8")
        for value in self.months:
            result[f"approval_month_{value:02d}"] = month.eq(value).astype("uint8")
        result["approval_month_missing"] = dates.isna().astype("uint8")
        result["approval_month_unseen"] = (dates.notna() & ~month.isin(self.months)).astype("uint8")
        return result
