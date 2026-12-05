# Housing data API

The read-only WSGI component serves the curated Cupertino evidence snapshot through `GET /v1/meta`, `/v1/jurisdictions`, `/v1/facts`, `/v1/projects` and `/v1/projects/{id}`. It has no training or inference dependency. It reads the existing verified-facts file without modifying it, hashes its bytes for snapshot identity, and validates the input version, fact IDs, source references, source URLs, income-band ordering, dates and unit counts. The snapshot verification date is serialized at midnight UTC as the reporting-date convention. No exact source fetch time is asserted.

The City APR and HCD RHNA series have separate IDs and are never merged. The historical project record is the 2018 Vallco approval, with 1,201 lower-income units. Its exact approval date and category were cross-checked against the matching raw APR row. Its address is documented, but conflicting source geocodes leave the public location null. A bounding-box query excludes it. Its permit-link status remains unresolved. The facts endpoint separately returns dated project changes and the Stevens Creek staff capacity projection. Every response identifies its snapshot and source references, and historical and projected fact types remain distinct.

The project catalog currently contains the verified historical case study. It does not expose a reconstructed adjudicated cohort or assign a negative permit outcome. The Cupertino pipeline returns typed 503 `snapshot_unavailable` while a reliable cohort funnel is unavailable. Model availability is false and project responses carry null scores and explanations. This component is scoped to Cupertino and does not claim statewide coverage. Production service routing and hosting are outside this implementation.

The API validates query parameters and binds pagination cursors to the snapshot, route and filters. It serves no parcel IDs, raw tracking IDs or private coordinates. Source lookups, privacy filtering for anything beyond this curated catalog, and approved public coordinate verification must happen before expanding coverage.

## Verification

Four in-process endpoint tests passed against the pinned evidence. They check provenance and RHNA series separation, project shape against the contract's required fields, location suppression and bbox exclusion, cursor scope, typed errors, and malformed snapshot rejection. A full OpenAPI response validator was unavailable.

```sh
cd ~/HousingGap
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/tmp/housinggap-data-api .venv/bin/python -m pytest -q -p no:cacheprovider /tmp/housinggap-data-api/tests
```

The test paths refer to the previously staged evidence and contract files. Those files were read from staging because the repository copies were unavailable. The repository itself was outside the writable workspace.
