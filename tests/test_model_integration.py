import io
import json
import os
from hashlib import sha256
from pathlib import Path
from wsgiref.util import setup_testing_defaults
from wsgiref.validate import validator

import numpy as np
import pandas as pd
import pytest

from api.server import create_backend

ROOT = Path(__file__).resolve().parent.parent
EVIDENCE = Path(os.environ.get("HOUSINGGAP_EVIDENCE", "/tmp/cupertino-evidence/cupertino_verified_facts.json"))
SCHEMAS = json.loads((ROOT / "api/openapi.yaml").read_text())["components"]["schemas"]
RUNS = ROOT / "data/processed/runs_v0_provisional"
RELEASE = Path(os.environ.get("HOUSINGGAP_RELEASE", RUNS / "release"))
DEV = ROOT / "data/processed/training_v0_provisional/dev_runner_input.parquet"
OFFLINE_RESULTS = RUNS / "run1/baseline/validation_results.json"
FROZEN_ARTIFACT_SHA256 = "692fc383361c96a0d09dd17622a05139fbac3f2325c2203c0f9fae2eda4dbb36"
PROFILE = {"entitlement_date": "2020-05-05"}
COLUMNS = ["entitlement_year", "approval_date_missing"] + [f"approval_month_{m:02d}" for m in range(1, 13)] + [
    "approval_month_missing", "approval_month_unseen"]
TRANSFORMER = {"median_year": 2020.0, "months": list(range(1, 13))}


def call(app, path, method="GET", body=None, content_type="application/json"):
    env = {}
    setup_testing_defaults(env)
    raw = body if isinstance(body, bytes) else (b"" if body is None else json.dumps(body).encode())
    env.update(PATH_INFO=path, REQUEST_METHOD=method, QUERY_STRING="", CONTENT_TYPE=content_type,
               CONTENT_LENGTH=str(len(raw)))
    env["wsgi.input"] = io.BytesIO(raw)
    response = []
    chunks = validator(app)(env, lambda status, headers, exc_info=None: response.append(
        (int(status.split()[0]), dict(headers))))
    try:
        payload = b"".join(chunks)
    finally:
        chunks.close()
    return response[0][0], response[0][1], json.loads(payload) if payload else None


def make_release(directory, *, approved=True, probability=0.25):
    directory.mkdir()
    artifact = json.dumps({"majority": {"class": 0, "linked_probability": probability},
                           "logistic_regression": {"transformer": TRANSFORMER}}).encode()
    (directory / "models.json").write_bytes(artifact)
    manifest = {
        "schema": "housinggap_model_release_v1", "approved": approved, "model_id": "test_release",
        "algorithm": "test baseline", "artifact": {"file": "models.json", "sha256": sha256(artifact).hexdigest()},
        "feature_schema_version": "entitlement_date_v1", "calibration_version": "none",
        "calibration_method": "uncalibrated", "training_n": 16, "training_linked": int(probability * 16),
        "threshold": 0.5, "supported_entitlement_dates": ["2018-01-01", "2023-12-31"],
        "transformer": TRANSFORMER, "feature_columns": COLUMNS, "limitations": ["test limitation"],
    }
    (directory / "release.json").write_text(json.dumps(manifest))
    return directory


def assert_contract(name, value):
    assert set(value) == set(SCHEMAS[name]["properties"]), name


def predict(app, body=None, **kwargs):
    return call(app, "/v1/predict", "POST", {"profile": PROFILE} if body is None else body, **kwargs)


def edit_manifest(**changes):
    def mutate(directory):
        path = directory / "release.json"
        path.write_text(json.dumps({**json.loads(path.read_text()), **changes}))
    return mutate


FAIL_CLOSED = {
    "missing_manifest": lambda d: (d / "release.json").unlink(),
    "corrupt_manifest": lambda d: (d / "release.json").write_text("{"),
    "tampered_artifact": lambda d: (d / "models.json").write_bytes(b'{"majority":{"linked_probability":0.9}}'),
    "count_mismatch": edit_manifest(training_linked=9),
    "transformer_mismatch": edit_manifest(transformer={"median_year": 2019.0, "months": TRANSFORMER["months"]}),
    "feature_schema_mismatch": edit_manifest(feature_columns=COLUMNS[:-1]),
    "path_traversal": edit_manifest(artifact={"file": "../models.json", "sha256": "0" * 64}),
    "missing_field": edit_manifest(threshold=None),
}


def test_unapproved_release_keeps_model_endpoints_unavailable(tmp_path):
    app = create_backend(EVIDENCE, model_release=make_release(tmp_path / "r", approved=False))
    status, _, body = predict(app)
    assert (status, body["error"]["code"], body["data"]) == (503, "model_unavailable", None)
    assert "not approved" in body["error"]["message"]
    assert call(app, "/v1/health/ready")[2]["data"]["model_available"] is False
    availability = call(app, "/v1/model/limitations")[2]["data"]["availability"]
    assert (availability["release_state"], availability["model_version"]) == ("unavailable", None)


@pytest.mark.parametrize("name", FAIL_CLOSED)
def test_invalid_release_fails_closed(tmp_path, name):
    release = make_release(tmp_path / "r")
    FAIL_CLOSED[name](release)
    app = create_backend(EVIDENCE, model_release=release)
    status, _, body = predict(app)
    assert (status, body["error"]["code"]) == (503, "model_unavailable")
    assert call(app, "/v1/model/card")[0] == 503
    assert call(app, "/v1/health/live")[2]["data"]["model_available"] is False


def test_approved_release_scores_and_binds_version(tmp_path):
    release = make_release(tmp_path / "r")
    app = create_backend(EVIDENCE, model_release=release)
    status, _, body = predict(app)
    assert status == 200 and body["error"] is None
    data, score, explanation = body["data"], body["data"]["score"], body["data"]["explanation"]
    for name, value in [("Prediction", data), ("Score", score), ("Explanation", explanation),
                        ("ModelVersion", score["model_version"]), ("Meta", body["meta"])]:
        assert_contract(name, value)
    manifest = json.loads((release / "release.json").read_text())
    version = {"model_version": "test_release", "artifact_sha256": manifest["artifact"]["sha256"],
               "feature_schema_version": "entitlement_date_v1", "calibration_version": "none"}
    assert score["model_version"] == explanation["model_version"] == body["meta"]["model_version"] == version
    assert body["meta"]["provenance"] == "modeled" and body["meta"]["snapshot_id"] and body["meta"]["as_of"]
    assert data["input"] == PROFILE and data["similar_project_ids"] is None
    assert (score["probability"], score["horizon_days"], score["target"]) == (
        0.25, 730, "apr_permit_link_within_730_days")
    assert (score["interval"], score["calibration_bin"], score["comparable_training_n"]) == (None, None, None)
    assert score["missing_reasons"] and score["out_of_range_flags"] == [] and score["provenance"] == "modeled"
    assert (explanation["reference_probability"], explanation["reference_n"],
            explanation["contribution_probability_points"]) == (0.25, 16, 0.0)
    assert (explanation["source_value"], explanation["source_missing"], explanation["association_only"]) == (
        "2020-05-05", False, True)


@pytest.mark.parametrize("raw,content_type", [
    (b"", "application/json"), (b"{", "application/json"), (b"[]", "application/json"),
    (b'{"profile":null}', "application/json"), (b'{"profile":{}}', "application/json"),
    (b'{"profile":{"entitlement_date":"2020-05-05"},"extra":1}', "application/json"),
    (b'{"profile":{"entitlement_date":"2020-05-05","extra":1}}', "application/json"),
    (b'{"profile":{"entitlement_date":20200505}}', "application/json"),
    (b'{"profile":{"entitlement_date":NaN}}', "application/json"),
    (b'{"profile":{"entitlement_date":"2020/05/05"}}', "application/json"),
    (b'{"profile":{"entitlement_date":"2020-5-5"}}', "application/json"),
    (b'{"profile":{"entitlement_date":"2020-02-30"}}', "application/json"),
    (b'{"profile":{"entitlement_date":" 2020-05-05"}}', "application/json"),
    (b'{"profile":{"entitlement_date":"2020-05-05"}}', "text/plain"),
    (b" " * 5000 + b'{"profile":{"entitlement_date":"2020-05-05"}}', "application/json"),
])
def test_invalid_input_is_rejected(tmp_path, raw, content_type):
    app = create_backend(EVIDENCE, model_release=make_release(tmp_path / "r"))
    status, _, body = predict(app, raw, content_type=content_type)
    assert (status, body["data"], body["error"]["code"]) == (400, None, "invalid_input")
    assert_contract("Error", body["error"])
    assert all(set(field) == {"path", "message"} for field in body["error"]["fields"])


@pytest.mark.parametrize("entitlement_date", ["2017-12-31", "2024-01-01", "0001-01-01", "9999-12-31"])
def test_out_of_support_dates_return_422(tmp_path, entitlement_date):
    app = create_backend(EVIDENCE, model_release=make_release(tmp_path / "r"))
    status, _, body = predict(app, {"profile": {"entitlement_date": entitlement_date}})
    assert (status, body["data"], body["error"]["code"]) == (422, None, "out_of_range")
    assert body["error"]["fields"][0]["path"] == "profile.entitlement_date"


@pytest.mark.parametrize("entitlement_date", ["2018-01-01", "2020-02-29", "2023-12-31"])
def test_supported_boundaries_return_valid_probabilities(tmp_path, entitlement_date):
    app = create_backend(EVIDENCE, model_release=make_release(tmp_path / "r"))
    status, _, body = predict(app, {"profile": {"entitlement_date": entitlement_date}})
    assert status == 200 and 0 <= body["data"]["score"]["probability"] <= 1


def test_card_wrong_method_and_unreleased_routes(tmp_path):
    release = make_release(tmp_path / "r")
    app = create_backend(EVIDENCE, model_release=release)
    status, _, body = call(app, "/v1/model/card")
    assert status == 200 and body["error"] is None
    assert_contract("ModelCard", body["data"])
    assert (body["data"]["training_n"], body["data"]["calibration_method"], body["data"]["threshold"]) == (
        16, "uncalibrated", 0.5)
    assert body["meta"]["provenance"] == "modeled" and body["meta"]["model_version"] == body["data"]["model_version"]
    assert call(app, "/v1/predict", "GET")[0] == 400
    for path, method in [("/v1/model/evaluation", "GET"), ("/v1/model/explanations", "GET"),
                         ("/v1/scenario/project", "POST"), ("/v1/scenario/pipeline", "POST")]:
        assert call(app, path, method)[0] == 503, path
    availability = call(app, "/v1/model/limitations")[2]["data"]["availability"]
    assert availability["release_state"] == "approved" and availability["model_available"] is True
    assert call(app, "/v1/health/ready")[2]["data"]["model_available"] is True


ARTIFACTS = RELEASE.exists() and DEV.exists() and OFFLINE_RESULTS.exists()


@pytest.mark.skipif(not ARTIFACTS, reason="local frozen artifacts are absent")
def test_provisional_release_is_not_served_by_default():
    status, _, body = predict(create_backend(EVIDENCE, model_release=RELEASE))
    assert (status, body["error"]["code"]) == (503, "model_unavailable")
    assert "not approved" in body["error"]["message"]


@pytest.mark.skipif(not ARTIFACTS, reason="local frozen artifacts are absent")
def test_application_matches_offline_baseline_predictions():
    app = create_backend(EVIDENCE, model_release=RELEASE, _allow_provisional=True)
    rows = pd.read_parquet(DEV)
    offline = float((rows.loc[rows.partition.eq("train"), "label_status"] == "linked").mean())
    served = {}
    for entitlement_date in sorted(rows.ENT_APPROVE_DT1.unique()):
        status, _, body = predict(app, {"profile": {"entitlement_date": entitlement_date}})
        assert status == 200, entitlement_date
        served[entitlement_date] = body["data"]["score"]["probability"]
        assert served[entitlement_date] == pytest.approx(offline, abs=1e-12)
    assert body["data"]["score"]["model_version"]["artifact_sha256"] == FROZEN_ARTIFACT_SHA256
    validation = rows[rows.partition.eq("validation")]
    app_probability = validation.ENT_APPROVE_DT1.map(served).to_numpy()
    outcome = validation.label_status.eq("linked").to_numpy().astype(float)
    expected = json.loads(OFFLINE_RESULTS.read_text())["metrics"]["majority"]["brier_score"]
    assert float(np.mean((app_probability - outcome) ** 2)) == pytest.approx(expected, abs=1e-12)
