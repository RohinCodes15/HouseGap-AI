# HousingGap backend integration

**GO for a local observed-only backend. NO-GO for model-backed integration.** The composition entry point registers all 16 operations from the staged v1 contract. Observed evidence and the historical project record are served from the verified Cupertino snapshot. The unadjudicated project funnel returns `503 snapshot_unavailable`. Prediction, both scenarios, model card, evaluation and explanations return `503 model_unavailable`. The scenario arithmetic module ships unchanged and remains disconnected from public requests until a calibrated release can supply its trusted inputs. No model artifact is loaded in this observed-only mode.

Startup loads and validates the snapshot once. A missing or invalid snapshot leaves liveness available and causes readiness and observed requests to return `503 snapshot_unavailable`. Readiness with a valid observed snapshot reports `model_available: false`. Browser CORS is opt-in for one exact HTTP(S) origin. Preflight checks the requested method and allows the Content-Type header. Unmatched origins receive no access-control grant.

## Start locally

The bundle contains the backend entry point, the existing observed-data and scenario modules, the integration tests, and this report. The evidence JSON and OpenAPI contract remain separate, unchanged inputs. After extracting the bundle, run from its root:

```sh
python3 -m api.server --evidence /tmp/cupertino-evidence/cupertino_verified_facts.json --app-origin http://localhost:3000 --host 127.0.0.1 --port 8000
```

Substitute the path to the verified facts file and the app's exact configured origin when appropriate. The standard-library WSGI server is a local runner. A hosted release requires an HTTPS-capable WSGI host and external routing configuration.

```sh
curl -i http://127.0.0.1:8000/v1/health/ready
curl -i http://127.0.0.1:8000/v1/facts
curl -i -X POST http://127.0.0.1:8000/v1/predict
```

## Verification

All 24 tests passed across integration, observed-data and scenario suites. The integration suite exercised all 16 contract operations for declared response status and envelope, WSGI validity, unavailable responses, invalid and missing evidence, invalid origins, and permitted and rejected preflight. A separate subprocess smoke started the module on an ephemeral loopback port, received HTTP 200 from readiness, confirmed model availability was false, and stopped the server. These are targeted checks, with no full OpenAPI instance validation or real model inference. The earlier smoke assertion confused the observed pipeline with the scenario pipeline because both paths end in the same word. The assertion was corrected and the suite rerun.

```sh
cd ~/HousingGap
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/tmp/housinggap-backend .venv/bin/python -m pytest -q -p no:cacheprovider /tmp/housinggap-backend/tests /tmp/housinggap-data-api/tests /tmp/housinggap-scenario/tests
```

The backend reports and contract were read from their staged copies. The repository was outside the writable workspace, so the assembled backend was staged separately.
