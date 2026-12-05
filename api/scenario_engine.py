"""Pure scenario arithmetic for eligible units attached to APR permit-link events."""
from dataclasses import dataclass
import math


@dataclass(frozen=True)
class Project:
    canonical_id: str
    eligible_units: int | None
    baseline_probability: float | None
    adjusted_probability: float | None = None


def _probability(value, field):
    if type(value) not in (float, int) or not 0 <= value <= 1:
        raise ValueError(f"{field} must be a finite probability between 0 and 1")
    return float(value)


def compare_projects(projects: list[Project]) -> dict:
    """Use pre-resolved canonical IDs and baseline probabilities from one release."""
    if not 1 <= len(projects) <= 100:
        raise ValueError("Provide between 1 and 100 projects")

    seen = set()
    details = []
    for project in projects:
        key = project.canonical_id
        if not isinstance(key, str) or not key.strip() or key != key.strip():
            raise ValueError("Each project requires a canonical ID")
        if key in seen:
            raise ValueError(f"Duplicate canonical project ID: {key}")
        seen.add(key)
        units = project.eligible_units
        if type(units) is not int or not 1 <= units <= 2**53 - 1:
            raise ValueError(f"Eligible capacity must be a positive integer for {key}")

        baseline = _probability(project.baseline_probability, "baseline_probability")
        adjusted = project.adjusted_probability
        changed = baseline if adjusted is None else _probability(adjusted, "adjusted_probability")
        details.append({
            "id": key, "eligible_units": units, "baseline_probability": baseline,
            "scenario_probability": changed, "probability_adjusted": adjusted is not None,
            "baseline_expected_units": units * baseline, "expected_units": units * changed,
            "delta_expected_units": units * (changed - baseline),
        })

    details.sort(key=lambda row: row["id"])
    return {
        "provenance": "hypothetical",
        "association_only": True,
        "target": "apr_permit_link_within_730_days",
        "expected_units_definition": "eligible units associated with projects with an APR permit link",
        "projects": details,
        "baseline_expected_units": math.fsum(row["baseline_expected_units"] for row in details),
        "expected_units": math.fsum(row["expected_units"] for row in details),
        "delta_expected_units": math.fsum(row["delta_expected_units"] for row in details),
        "expected_units_interval": None,
    }
