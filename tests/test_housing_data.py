import json
from pathlib import Path
from urllib.parse import urlencode
from wsgiref.util import setup_testing_defaults

import pytest

from api.housing_data import create_app

EVIDENCE = Path("/tmp/cupertino-evidence/cupertino_verified_facts.json")
CONTRACT = Path("/tmp/housinggap-api-contract/api/openapi.yaml")


def get(path, query=None):
    env = {}
    setup_testing_defaults(env)
    env.update(PATH_INFO=path, QUERY_STRING=urlencode(query or {}))
    status = []
    payload = create_app(EVIDENCE)(env, lambda line, headers: status.append(int(line.split()[0])))
    return status[0], json.loads(b"".join(payload))


def test_separate_rhna_series_and_source_provenance():
    code, body = get("/v1/jurisdictions", {"cycle": "6"})
    assert code == 200 and body["error"] is None
    items = {item["series_id"]: item for item in body["data"]["items"]}
    assert len(items) == 2
    assert sum(b["reported_units"] for b in items["city_apr_2025"]["bands"]) == 368
    assert sum(b["reported_units"] for b in items["hcd_cycle6"]["bands"]) == 259
    _, catalog = get("/v1/meta")
    assert catalog["meta"]["snapshot_id"] == body["meta"]["snapshot_id"]
    assert not catalog["data"]["availability"]["model_available"]
    ids = {s["source_id"] for s in catalog["data"]["sources"]}
    assert all(set(item["source_ids"]) <= ids for item in items.values())


def test_history_has_no_project_pin_or_predicted_outcome():
    code, result = get("/v1/projects/cupertino-vallco-2018")
    assert code == 200
    p = result["data"]["project"]
    assert p["deed_restricted_lower_income_units"] == 1201
    assert p["entitlement_date"] == "2018-09-21"
    assert p["location"] is p["model_score"] is p["linked_permit_date"] is None
    assert p["label_status"] == "unresolved"
    schema = json.loads(CONTRACT.read_text())["components"]["schemas"]["Project"]
    assert set(p) == set(schema["required"])
    assert get("/v1/projects", {"bbox": "-123,36,-121,38"})[1]["data"]["items"] == []


def test_cursor_and_errors():
    _, first = get("/v1/facts", {"limit": "1"})
    cursor = first["data"]["page"]["next_cursor"]
    code, second = get("/v1/facts", {"limit": "1", "cursor": cursor})
    assert code == 200 and first["data"]["items"] != second["data"]["items"]
    assert get("/v1/facts", {"limit": "2", "cursor": cursor})[0] == 400
    assert get("/v1/projects", {"bbox": "0,nan,2,3"})[0] == 400
    assert get("/v1/projects/unknown")[0] == 404
    code, blocked = get("/v1/jurisdictions/cupertino/pipeline")
    assert code == 503 and blocked["error"]["code"] == "snapshot_unavailable"


def test_rejects_malformed_snapshot(tmp_path):
    evidence = json.loads(EVIDENCE.read_text())
    series = next(x for x in evidence["facts"] if x["id"] == "cycle6_apr25")
    series["allocation"][0] = True
    f = tmp_path / "bad.json"
    f.write_text(json.dumps(evidence))
    with pytest.raises(ValueError, match="housing unit count"):
        create_app(f)
