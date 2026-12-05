import json
import os
from pathlib import Path
from wsgiref.util import setup_testing_defaults
from wsgiref.validate import validator

import pytest

from api.server import create_backend

EVIDENCE = Path(os.environ.get("HOUSINGGAP_EVIDENCE", "/tmp/cupertino-evidence/cupertino_verified_facts.json"))
CONTRACT = Path(os.environ.get("HOUSINGGAP_CONTRACT", "/tmp/housinggap-api-contract/api/openapi.yaml"))
ORIGIN = "http://localhost:3000"


def request(app, path, method="GET", **overrides):
    env = {}
    setup_testing_defaults(env)
    env["QUERY_STRING"] = ""
    env.update(PATH_INFO=path, REQUEST_METHOD=method, **overrides)
    response = []
    chunks = validator(app)(env, lambda status, headers, exc_info=None: response.append(
        (int(status.split()[0]), dict(headers))
    ))
    try:
        raw = b"".join(chunks)
    finally:
        chunks.close()
    status, headers = response[0]
    return status, headers, json.loads(raw) if raw else None


def test_all_contract_routes_registered():
    spec = json.loads(CONTRACT.read_text())
    app = create_backend(EVIDENCE)
    for template, operations in spec["paths"].items():
        path = template.replace("{slug}", "cupertino").replace("{id}", "cupertino-vallco-2018")
        for method, operation in operations.items():
            status, _, payload = request(app, path, method.upper())
            assert str(status) in operation["responses"], template
            assert set(payload) == {"data", "meta", "error"}
            assert status == (503 if method == "post" or path.endswith(
                ("/model/card", "/model/evaluation", "/model/explanations", "/pipeline")
            ) else 200), template
            if status == 503:
                assert payload["data"] is None
                assert payload["error"]["code"] == (
                    "snapshot_unavailable" if path.startswith("/v1/jurisdictions/") else "model_unavailable"
                )
            else:
                assert payload["error"] is None


@pytest.mark.parametrize("corrupt", [False, True])
def test_liveness_survives_missing_or_invalid_snapshot(tmp_path, corrupt):
    path = tmp_path / "evidence.json"
    if corrupt:
        path.write_text("{")
    app = create_backend(path)
    assert request(app, "/v1/health/live")[0] == 200
    assert request(app, "/v1/health/ready")[2]["error"]["code"] == "snapshot_unavailable"
    assert request(app, "/v1/facts")[0] == 503


def test_cors_is_origin_and_method_bound():
    app = create_backend(EVIDENCE, ORIGIN)
    params = {"HTTP_ORIGIN": ORIGIN, "HTTP_ACCESS_CONTROL_REQUEST_METHOD": "POST",
              "HTTP_ACCESS_CONTROL_REQUEST_HEADERS": "content-type"}
    status, headers, body = request(app, "/v1/predict", "OPTIONS", **params)
    assert status == 204 and body is None
    assert headers["Access-Control-Allow-Origin"] == ORIGIN
    assert request(app, "/v1/predict", "OPTIONS",
                   **(params | {"HTTP_ACCESS_CONTROL_REQUEST_METHOD": "GET"}))[0] == 400
    disallowed = request(app, "/v1/facts", HTTP_ORIGIN="https://other.example")
    assert "Access-Control-Allow-Origin" not in disallowed[1]
    assert request(app, "/v1/facts", HTTP_ORIGIN=ORIGIN)[1]["Access-Control-Allow-Origin"] == ORIGIN


def test_invalid_origin_and_audit_cursor():
    with pytest.raises(ValueError, match="origin"):
        create_backend(EVIDENCE, "https://example.org/path")
    assert request(create_backend(EVIDENCE), "/v1/audit", QUERY_STRING="cursor=bad")[0] == 400
