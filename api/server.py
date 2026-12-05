"""HousingGap observed-only backend entry point."""
import argparse
from http import HTTPStatus
import json
import logging
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from wsgiref.simple_server import make_server

from api.housing_data import create_app
from api.model_release import InvalidInput, OutOfRange, ReleaseUnavailable, load_release, read_body

NO_RELEASE = "No approved frozen model release"
SERVED = {"/v1/predict", "/v1/model/card"}
BLOCKED = {
    "/v1/predict": "POST", "/v1/scenario/project": "POST", "/v1/scenario/pipeline": "POST",
    "/v1/model/card": "GET", "/v1/model/evaluation": "GET", "/v1/model/explanations": "GET",
}
OBSERVED = {"/v1/meta", "/v1/facts", "/v1/jurisdictions", "/v1/projects"}
LOCAL = {"/v1/health/live", "/v1/health/ready", "/v1/model/limitations", "/v1/audit"}
EMPTY_META = {"api_version": "v1", "as_of": None, "snapshot_id": None,
              "provenance": "observed", "model_version": None, "warnings": []}


def create_backend(evidence_path: Path, app_origin: str | None = None, model_release: Path | None = None,
                   *, _allow_provisional: bool = False):
    release, release_reason = None, NO_RELEASE
    if model_release is not None:
        try:
            release = load_release(model_release, allow_provisional=_allow_provisional)
        except ReleaseUnavailable as error:
            release_reason = str(error)
    availability = {"model_available": release is not None,
                    "release_state": "approved" if release else "unavailable",
                    "model_version": release.model_version if release else None,
                    "reason": None if release else release_reason}
    if app_origin:
        parsed = urlsplit(app_origin)
        if (parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username
                or parsed.password or parsed.path or parsed.query or parsed.fragment
                or app_origin != f"{parsed.scheme}://{parsed.netloc}"
                or any(char.isspace() for char in app_origin)):
            raise ValueError("app_origin must be one exact HTTP(S) origin")
        _ = parsed.port  # Reject malformed ports during startup.
    try:
        housing = create_app(evidence_path)
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        housing = None
    if housing is None:
        metadata = EMPTY_META
    else:
        response = housing({"PATH_INFO": "/v1/meta", "REQUEST_METHOD": "GET"}, lambda status, headers: None)
        metadata = json.loads(b"".join(response))["meta"]

    def app(environ, start_response):
        path = environ.get("PATH_INFO", "")
        method = environ.get("REQUEST_METHOD", "")
        origin = environ.get("HTTP_ORIGIN")
        cors = [("Vary", "Origin")]
        if app_origin and origin == app_origin:
            cors.append(("Access-Control-Allow-Origin", app_origin))

        def send(status, *, data=None, code=None, message=None, fields=None, meta=None):
            error = {"code": code, "message": message, "fields": fields or []} if code else None
            payload = json.dumps({"data": data, "meta": meta or metadata, "error": error}, allow_nan=False).encode()
            start_response(f"{status} {HTTPStatus(status).phrase}",
                           [("Content-Type", "application/json"), ("Content-Length", str(len(payload))), *cors])
            return [payload]

        is_observed = path in OBSERVED or (
            path.startswith("/v1/projects/") and len(path.split("/")) == 4 and bool(path.split("/")[-1])
        ) or (
            path.startswith("/v1/jurisdictions/") and path.endswith("/pipeline")
            and len(path.split("/")) == 5 and bool(path.split("/")[3])
        )
        expected = BLOCKED.get(path) or ("GET" if is_observed or path in LOCAL else None)
        if expected is None:
            return send(404, code="not_found", message="Resource not found")
        if method == "OPTIONS":
            headers = {part.strip().lower() for part in
                       environ.get("HTTP_ACCESS_CONTROL_REQUEST_HEADERS", "").split(",")} - {""}
            if (not app_origin or origin != app_origin or headers - {"content-type"}
                    or environ.get("HTTP_ACCESS_CONTROL_REQUEST_METHOD") != expected):
                return send(400, code="invalid_input", message="Preflight is not allowed")
            start_response("204 No Content", [("Access-Control-Allow-Methods", expected),
                                             ("Access-Control-Allow-Headers", "Content-Type"),
                                             ("Vary", "Access-Control-Request-Method, Access-Control-Request-Headers"),
                                             *cors])
            return []
        if method != expected:
            return send(400, code="invalid_input", message=f"This operation requires {expected}")
        if path in BLOCKED:
            if release is None:
                return send(503, code="model_unavailable", message=release_reason)
            if path not in SERVED:
                return send(503, code="model_unavailable", message="Not published for this model release")
            if housing is None:
                return send(503, code="snapshot_unavailable", message="The observed snapshot is unavailable")
            if path == "/v1/model/card":
                return send(200, data=release.card(), meta=release.meta(metadata))
            try:
                prediction = release.predict(read_body(environ), environ.get("CONTENT_TYPE"))
            except OutOfRange as error:
                return send(422, code="out_of_range", message=str(error), fields=error.fields)
            except InvalidInput as error:
                return send(400, code="invalid_input", message=str(error), fields=error.fields)
            except Exception:
                logging.getLogger(__name__).exception("Prediction failed")
                return send(503, code="service_unavailable", message="Prediction failed")
            return send(200, data=prediction, meta=release.meta(metadata))
        if path == "/v1/health/live":
            return send(200, data={"status": "ok", "check": "liveness", "model_available": availability["model_available"]})
        if housing is None:
            return send(503, code="snapshot_unavailable", message="The observed snapshot is unavailable")
        if path == "/v1/health/ready":
            return send(200, data={"status": "ok", "check": "readiness", "model_available": availability["model_available"]})
        if path == "/v1/model/limitations":
            return send(200, data={
                "availability": availability,
                "items": [{"code": "apr_linkage_scope",
                           "description": "APR permit linkage does not establish actual nonconversion or occupancy.",
                           "source_ids": ["hcd_apr"]}],
            })
        if path == "/v1/audit":
            try:
                query = parse_qs(environ.get("QUERY_STRING", ""), strict_parsing=True,
                                 keep_blank_values=True, max_num_fields=2)
                limit = query.get("limit", ["25"])
                if set(query) - {"limit"} or len(limit) != 1 or not 1 <= int(limit[0]) <= 100:
                    raise ValueError
            except ValueError:
                return send(400, code="invalid_input", message="Invalid audit pagination")
            return send(200, data={"items": [{
                "id": "model-release-unavailable", "as_of": metadata["as_of"][:10],
                "scope": "model_release", "status": "unverified",
                "summary": "No approved frozen model release is available.", "source_ids": [],
            }], "page": {"next_cursor": None}})
        return housing(environ, lambda status, headers: start_response(status, headers + cors))
    return app


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--evidence", type=Path, required=True)
    parser.add_argument("--app-origin")
    parser.add_argument("--model-release", type=Path,
                        help="Directory with release.json and its artifact; served only if approved and intact")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    options = parser.parse_args()
    app = create_backend(options.evidence, options.app_origin, options.model_release)
    with make_server(options.host, options.port, app) as server:
        print(f"HousingGap listening on http://{options.host}:{server.server_port}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
