"""Shared constants and normalizers for HousingGap Phase 1."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
PROCESSED = ROOT / "data" / "processed"
REPORTS = ROOT / "reports"

CKAN = "https://data.ca.gov/api/3/action/package_show?id="
# Pinned resources (CKAN resource ids). filename -> (dataset slug, resource id)
APR = "housing-element-annual-progress-report-apr-data-by-jurisdiction-and-year"
RHNA = "rhna-progress-report"
RESOURCES = {
    "tablea.csv": (APR, "c78b769d-cc02-4050-91ef-79ded665b5a8"),
    "tablea2.csv": (APR, "fe505d9b-8c36-42ba-ba30-08bc4f34e022"),
    "tablea_datadictionary.docx": (APR, "198bded5-7a17-4e1e-bea5-688dbb439c6d"),
    "tablea2_datadictionary.docx": (APR, "354a375a-821d-4d4e-97ab-4d79c2925fce"),
    "rhna_progress_5.csv": (RHNA, "cff0bc49-dd85-43a1-b1d5-1cfa7cf1ae22"),
    "rhna_progress_6.csv": (RHNA, "1e80a9cf-724c-432d-8374-e9708a6a92dc"),
}

# Income bands are disjoint AMI bands (0-15, 15-30, 30-50, 50-80% AMI) per HCD data dictionary.
LOWER_INCOME_DR = [
    "ACUTELY_LOW_INCOME_DR", "EXTREMELY_LOW_INCOME_DR", "VLOW_INCOME_DR", "LOW_INCOME_DR",
]
LOWER_INCOME_NDR = [c.replace("_DR", "_NDR") for c in LOWER_INCOME_DR]

# --- Target definition (fixed BEFORE computing final metrics) ---
HORIZON_DAYS = 730            # stalled = no building permit within 24 months of entitlement
COHORT_START = "2018-01-01"   # earlier entitlements only appear if they later got permits (outcome-selected)
COHORT_END = "2023-12-31"     # last entitlement date whose 730-day window can close by end of 2025
TRAIN_YEARS = (2018, 2021)
VAL_YEAR = 2022
TEST_YEAR = 2023
HOLDOUT_COUNTY = "SANTA CLARA"

# --- Pre-registered GO / NO-GO thresholds ---
THRESHOLDS = {
    "min_labeled_projects": 1500,
    "min_minority_class_share": 0.15,
    "min_jurisdictions_with_3plus": 100,
    "min_test_year_projects": 300,
    "min_holdout_county_projects": 30,
    "min_linkage_precision_audit": 0.90,
}


def norm_id(series):
    """Uppercase alphanumerics only; empty -> NA."""
    s = series.astype("string").str.upper().str.replace(r"[^A-Z0-9]", "", regex=True)
    return s.mask(s.isin(["", "NAN", "NONE"]))


def norm_apn_list(series):
    """Split multi-APN cells on , ; / and normalise each APN."""
    parts = series.astype("string").str.upper().str.split(r"[,;/]\s*")
    return parts.apply(
        lambda xs: sorted({"".join(ch for ch in x if ch.isalnum()).lstrip("0") for x in xs} - {"", "NAN"})
        if isinstance(xs, list) else []
    )
