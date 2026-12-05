"""Read-only observed housing API backed by the curated Cupertino evidence snapshot."""
from datetime import date
from hashlib import sha256
from http import HTTPStatus
import json
import math
import re
from urllib.parse import parse_qs, urlsplit


def _required_string(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Expected nonempty source text")
    return value


def _count(value):
    if type(value) is not int or value < 0:
        raise ValueError("Expected a nonnegative housing unit count")
    return value


def create_app(evidence_path):
    payload = evidence_path.read_bytes()
    evidence = json.loads(payload)
    if evidence["schema_version"] != 1 or evidence["jurisdiction"] != "Cupertino":
        raise ValueError("Unsupported evidence schema or jurisdiction")
    as_of = date.fromisoformat(evidence["as_of"]).isoformat() + "T00:00:00Z"
    snapshot = "sha256:" + sha256(payload).hexdigest()
    facts = {row["id"]: row for row in evidence["facts"]}
    if len(facts) != len(evidence["facts"]):
        raise ValueError("Duplicate source fact IDs")
    sources = []
    for key, item in sorted(evidence["sources"].items()):
        url = _required_string(item["url"])
        if urlsplit(url).scheme != "https" or not urlsplit(url).hostname:
            raise ValueError("Expected an HTTPS source URL")
        published = item.get("publication_date")
        if published is not None:
            date.fromisoformat(published)
        sources.append({
            "source_id": key, "title": item.get("locator") or item.get("title") or key,
            "publisher": _required_string(item["publisher"]), "url": url,
            "publication_date": published, "retrieved_at": as_of,
            "locator": item.get("locator") or (f"PDF page {item['pdf_page']}" if "pdf_page" in item else None),
            "license": item.get("license") or item.get("rights"), "sha256": None,
        })
    if any(row["source"] not in evidence["sources"] for row in facts.values()):
        raise ValueError("Unresolved fact source ID")

    series = []
    city = facts["cycle6_apr25"]
    for key, cycle, series_id in [
        ("cycle5_hcd", 5, "hcd_cycle5"), ("cycle6_hcd", 6, "hcd_cycle6"), ("cycle6_apr25", 6, "city_apr_2025")
    ]:
        item = facts[key]
        start, end = city["period"] if cycle == 6 else ("2015-01-31", "2023-01-31")
        bands = ["very_low", "low", "moderate", "above_moderate"]
        if item["bands"] != bands:
            raise ValueError("Unexpected RHNA income-band ordering")
        remaining = item.get("remaining", [None] * 4)
        values = list(zip(bands, item["allocation"], item.get("credited_cumulative", item.get("credited")),
                          remaining, strict=True))
        if len(values) != 4:
            raise ValueError("Expected four RHNA income bands")
        for _, target, reported, left in values:
            _count(target)
            _count(reported)
            if left is not None and _count(left) != max(0, target - reported):
                raise ValueError("Remaining RHNA conflicts with the source series")
        series.append({
            "slug": "cupertino", "name": "Cupertino", "county": "Santa Clara", "cycle": cycle,
            "period_start": date.fromisoformat(start).isoformat(), "period_end": date.fromisoformat(end).isoformat(),
            "reporting_year": item.get("reporting_year"), "series_id": series_id,
            "units_definition": ("Units credited from building permits, including projection-period credits"
                                 if key == "cycle6_apr25" else "Units credited as reported in the pinned HCD RHNA extract"),
            "source_ids": [item["source"]],
            "bands": [{"income_band": band, "target_units": target, "reported_units": reported, "remaining_units": left}
                      for band, target, reported, left in values],
        })

    exposed_facts = []
    for key, field, measurement, year in [
        ("apr24_activity", "entitled", "entitled_units", 2024),
        ("apr24_activity", "permitted", "permitted_units", 2024),
        ("apr24_activity", "completed", "completed_units", 2024),
        ("rise_original", "lower_income", "historical_approval", 2018),
        ("rise_second_modification", "affordable", "historical_approval", 2024),
        ("rise_third_modification", "affordable", "historical_approval", 2026),
        ("stevens_creek_capacity", "city_lower_income_deficit_after_scenario", "site_capacity_projection", 2026),
    ]:
        row = facts[key]
        exposed_facts.append({
            "id": f"{key}.{field}", "jurisdiction_slug": "cupertino",
            "definition": row.get("definition") or "Income-restricted units in the dated Vallco approval",
            "unit": "housing units", "reporting_year": year, "measurement_kind": measurement,
            "status": {"historical_approval": "historical", "site_capacity_projection": "projected"}.get(
                measurement, "reported"
            ), "value": _count(row[field]), "source_ids": [row["source"]],
        })

    rise = facts["rise_original"]
    project = {
        "id": "cupertino-vallco-2018", "jurisdiction_slug": "cupertino", "county": "Santa Clara",
        "unit_category": "5+", "total_units": _count(rise["total"]),
        "deed_restricted_lower_income_units": _count(rise["lower_income"]),
        "entitlement_date": "2018-09-21",
        "address": _required_string(evidence["geography"]["project_location"]["address"]),
        "location": None, "label_status": "unresolved", "evidence_status": "provisional",
        "linkage_tier": None, "linked_permit_date": None, "source_ids": ["hcd21", "hcd_apr", "rise"],
        "model_score": None,
    }
    if project["total_units"] < 5:
        project["address"] = None
    availability = {"model_available": False, "release_state": "unavailable", "model_version": None,
                    "reason": "No approved frozen model release"}
    meta = {"api_version": "v1", "as_of": as_of, "snapshot_id": snapshot, "provenance": "observed",
            "model_version": None, "warnings": [
                "City and HCD RHNA series differ. Compare within one source series.",
                "The project catalog contains a verified historical case study. An adjudicated cohort is unavailable.",
            ]}

    def page(path, query, records):
        limit = int(query.get("limit", "25"))
        if not 1 <= limit <= 100:
            raise ValueError("limit must be in [1, 100]")
        binding = json.dumps([snapshot, path, {k: v for k, v in query.items() if k != "cursor"}], sort_keys=True)
        token = sha256(binding.encode()).hexdigest()
        offset = 0
        if "cursor" in query:
            cursor = re.fullmatch(r"([1-9][0-9]{0,5})\.([0-9a-f]{64})", query["cursor"])
            if not cursor or cursor[2] != token:
                raise ValueError("Invalid cursor for this snapshot and query")
            offset = int(cursor[1])
            if offset >= len(records) or offset % limit:
                raise ValueError("Invalid cursor offset")
        end = offset + limit
        return {"items": records[offset:end], "page": {"next_cursor": f"{end}.{token}" if end < len(records) else None}}

    def app(environ, start_response):
        path = environ.get("PATH_INFO", "")
        data, error, status = None, None, 200
        allowed = {
            "/v1/meta": set(),
            "/v1/jurisdictions": {"limit", "cursor", "cycle", "county", "series_id"},
            "/v1/facts": {"limit", "cursor", "jurisdiction_slug"},
            "/v1/projects": {"limit", "cursor", "bbox", "county", "year", "unit_category", "label_status"},
        }
        try:
            parsed = parse_qs(environ.get("QUERY_STRING", ""), keep_blank_values=True,
                              strict_parsing=True, max_num_fields=10)
            if set(parsed) - allowed.get(path, set()) or any(len(v) != 1 or not v[0] for v in parsed.values()):
                raise ValueError("Unsupported, duplicate, or empty query field")
            query = {key: value[0] for key, value in parsed.items()}
            if environ.get("REQUEST_METHOD") != "GET":
                raise ValueError("Housing data routes require GET")
            if path == "/v1/meta":
                data = {"availability": availability, "sources": sources, "cohort_thresholds": []}
            elif path == "/v1/jurisdictions":
                if "cycle" in query and query["cycle"] not in {"5", "6"}:
                    raise ValueError("cycle must be 5 or 6")
                records = [r for r in series if all(
                    str(r[k]).casefold() == query[k].casefold() for k in ("cycle", "county", "series_id") if k in query
                )]
                data = page(path, query, records)
            elif path == "/v1/facts":
                data = page(path, query, [r for r in exposed_facts
                                          if r["jurisdiction_slug"] == query.get("jurisdiction_slug", "cupertino")])
            elif path == "/v1/projects":
                if "year" in query and (not re.fullmatch(r"[0-9]{4}", query["year"]) or int(query["year"]) < 1900):
                    raise ValueError("year must be a four-digit entitlement year")
                if "label_status" in query and query["label_status"] not in {
                    "linked_within_window", "no_link_within_observed_window", "window_open", "unresolved", "excluded"
                }:
                    raise ValueError("Unknown label_status")
                if "bbox" in query:
                    bounds = [float(v) for v in query["bbox"].split(",")]
                    if len(bounds) != 4 or not all(map(math.isfinite, bounds)):
                        raise ValueError("bbox requires four finite coordinates")
                    west, south, east, north = bounds
                    if not (-180 <= west <= east <= 180 and -90 <= south <= north <= 90):
                        raise ValueError("bbox is outside supported bounds or reversed")
                record = project | {"year": project["entitlement_date"][:4]}
                filters = set(query) & {"county", "year", "unit_category", "label_status"}
                matches = all(str(record[k]).casefold() == query[k].casefold() for k in filters)
                data = page(path, query, [project] if matches and "bbox" not in query else [])
            elif path == "/v1/projects/" + project["id"]:
                data = {"project": project, "similar_project_ids": None, "explanation": None}
            elif path == "/v1/jurisdictions/cupertino/pipeline":
                status, error = 503, ("snapshot_unavailable", "An adjudicated project funnel is unavailable")
            else:
                status, error = 404, ("not_found", "Housing resource not found")
        except ValueError as exc:
            status, error = 400, ("invalid_input", str(exc))
        body = json.dumps({"data": data, "meta": meta,
                           "error": {"code": error[0], "message": error[1], "fields": []} if error else None},
                          allow_nan=False).encode()
        start_response(f"{status} {HTTPStatus(status).phrase}",
                       [("Content-Type", "application/json"), ("Content-Length", str(len(body)))])
        return [body]
    return app
