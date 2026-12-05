"""Frozen model release loader and scorer for the recorded entitlement approval date."""
from dataclasses import dataclass
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
import re

import pandas as pd

from ml.entitlement_features import DATE_COLUMN, EntitlementFeatures

SCHEMA = "housinggap_model_release_v1"
TARGET = "apr_permit_link_within_730_days"
MAX_BODY_BYTES = 4096
ISO_DATE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
SHA256 = re.compile(r"[0-9a-f]{64}")
CALIBRATION_METHODS = {"uncalibrated", "sigmoid", "isotonic"}
SOURCE_PROVENANCE = "APR Table A2 entitlement-year row"
EXCLUDED_FIELDS = ["BP_*", "CO_*", "NO_BUILDING_PERMITS", "NO_OTHER_FORMS_OF_READINESS", "NOTES", "PROJECT_NAME",
                   "UNIT_CAT", "TENURE", "DENSITY_BONUS_TOTAL", "LATITUDE", "LONGITUDE"]
MISSING_REASONS = [
    "interval: the constant prevalence baseline has no supported interval method",
    "calibration_bin: baseline probabilities are uncalibrated and constant",
    "comparable_training_n: not computed for the baseline",
]


class ReleaseUnavailable(Exception):
    """The release is absent, unapproved or failed an integrity check."""


class InvalidInput(ValueError):
    def __init__(self, path: str, message: str):
        super().__init__(message)
        self.fields = [{"path": path, "message": message}]


class OutOfRange(InvalidInput):
    """A well-formed input outside the approved model support."""


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def _text(value) -> bool:
    return isinstance(value, str) and bool(value.strip())


def _validated_manifest(manifest: dict) -> dict:
    _require(manifest["schema"] == SCHEMA and isinstance(manifest["approved"], bool), "schema or approval flag")
    artifact = manifest["artifact"]
    _require(Path(artifact["file"]).name == artifact["file"] and artifact["file"] not in ("", ".", ".."),
             "artifact file must be a bare filename")
    _require(bool(SHA256.fullmatch(artifact["sha256"])), "artifact digest")
    n, linked = manifest["training_n"], manifest["training_linked"]
    _require(all(isinstance(v, int) and not isinstance(v, bool) for v in (n, linked)) and 0 <= linked <= n and n >= 1,
             "training counts")
    threshold = manifest["threshold"]
    _require(isinstance(threshold, (int, float)) and not isinstance(threshold, bool) and 0 <= threshold <= 1,
             "threshold")
    _require(all(_text(manifest[k]) for k in ("model_id", "algorithm", "feature_schema_version", "calibration_version")),
             "identifiers")
    _require(manifest["calibration_method"] in CALIBRATION_METHODS, "calibration method")
    _require(isinstance(manifest["limitations"], list) and all(map(_text, manifest["limitations"])), "limitations")
    _require(isinstance(manifest["feature_columns"], list) and all(map(_text, manifest["feature_columns"])),
             "feature columns")
    low, high = (date.fromisoformat(v) for v in manifest["supported_entitlement_dates"])
    _require(low <= high, "supported date range")
    return manifest


@dataclass(frozen=True)
class Release:
    model_version: dict
    probability: float
    manifest: dict
    transformer: EntitlementFeatures
    support: tuple

    def meta(self, base: dict) -> dict:
        return {**base, "provenance": "modeled", "model_version": self.model_version}

    def card(self) -> dict:
        manifest = self.manifest
        return {
            "model_version": self.model_version, "algorithm": manifest["algorithm"], "target": TARGET,
            "training_n": manifest["training_n"],
            "features": [{"name": DATE_COLUMN, "unit": "calendar_date", "source": SOURCE_PROVENANCE}],
            "excluded_fields": EXCLUDED_FIELDS, "threshold": manifest["threshold"], "interval_method": None,
            "calibration_method": manifest["calibration_method"], "limitations": manifest["limitations"],
        }

    def predict(self, raw: bytes, content_type: str | None) -> dict:
        entitlement_date = self._parse(raw, content_type)
        features = self.transformer.transform(pd.DataFrame({DATE_COLUMN: [entitlement_date]}, index=["input"]))
        if list(features.columns) != self.manifest["feature_columns"]:
            raise RuntimeError("Request features disagree with the frozen feature schema")
        probability = self.probability
        source = {"name": DATE_COLUMN, "unit": "calendar_date", "provenance": SOURCE_PROVENANCE,
                  "model_features": list(features.columns)}
        return {
            "input": {"entitlement_date": entitlement_date},
            "score": {"probability": probability, "horizon_days": 730, "target": TARGET, "interval": None,
                      "calibration_bin": None, "comparable_training_n": None, "out_of_range_flags": [],
                      "missing_reasons": MISSING_REASONS, "model_version": self.model_version,
                      "provenance": "modeled"},
            "explanation": {"method": "single_source_shapley", "association_only": True, "source": source,
                            "source_value": entitlement_date, "source_missing": False,
                            "reference_probability": self.probability, "reference_n": self.manifest["training_n"],
                            "calibrated_probability": probability,
                            "contribution_probability_points": probability - self.probability,
                            "model_version": self.model_version, "provenance": "modeled"},
            "similar_project_ids": None,
        }

    def _parse(self, raw: bytes, content_type: str | None) -> str:
        if (content_type or "").split(";")[0].strip().lower() != "application/json":
            raise InvalidInput("content-type", "Expected application/json")
        if not raw:
            raise InvalidInput("body", "A JSON body is required")

        def reject(constant):
            raise ValueError(constant)

        try:
            body = json.loads(raw.decode("utf-8"), parse_constant=reject)
        except ValueError:  # UnicodeDecodeError is a ValueError
            raise InvalidInput("body", "Malformed JSON") from None
        if not isinstance(body, dict) or set(body) != {"profile"}:
            raise InvalidInput("body", "Expected exactly one field: profile")
        profile = body["profile"]
        if not isinstance(profile, dict) or set(profile) != {"entitlement_date"}:
            raise InvalidInput("profile", "Expected exactly one field: entitlement_date")
        value = profile["entitlement_date"]
        if not isinstance(value, str) or not ISO_DATE.fullmatch(value):
            raise InvalidInput("profile.entitlement_date", "Expected a YYYY-MM-DD string")
        try:
            parsed = date.fromisoformat(value)
        except ValueError:
            raise InvalidInput("profile.entitlement_date", "Not a valid calendar date") from None
        low, high = self.support
        if not low <= parsed <= high:
            raise OutOfRange("profile.entitlement_date", f"Supported dates are {low} to {high}")
        return value


def read_body(environ) -> bytes:
    try:
        length = int(environ.get("CONTENT_LENGTH") or 0)
    except ValueError:
        raise InvalidInput("body", "Invalid Content-Length") from None
    if not 0 <= length <= MAX_BODY_BYTES:
        raise InvalidInput("body", f"Body must be at most {MAX_BODY_BYTES} bytes")
    return environ["wsgi.input"].read(length)


def load_release(directory, *, allow_provisional: bool = False) -> Release:
    """Fail closed: any problem raises ReleaseUnavailable and leaves model endpoints unavailable."""
    directory = Path(directory)
    try:
        manifest = _validated_manifest(json.loads((directory / "release.json").read_text()))
        if not manifest["approved"] and not allow_provisional:
            raise ReleaseUnavailable("Model release is not approved")
        payload = (directory / manifest["artifact"]["file"]).read_bytes()
        if sha256(payload).hexdigest() != manifest["artifact"]["sha256"]:
            raise ReleaseUnavailable("Model artifact digest does not match the release manifest")
        artifact = json.loads(payload)
        probability = float(artifact["majority"]["linked_probability"])
        _require(0 <= probability <= 1 and abs(probability - manifest["training_linked"] / manifest["training_n"]) < 1e-9,
                 "baseline probability disagrees with training counts")
        _require(artifact["logistic_regression"]["transformer"] == manifest["transformer"],
                 "preprocessing state disagrees with the artifact")
        transformer = EntitlementFeatures(float(manifest["transformer"]["median_year"]),
                                          tuple(int(m) for m in manifest["transformer"]["months"]))
        support = tuple(date.fromisoformat(v) for v in manifest["supported_entitlement_dates"])
        probe = transformer.transform(pd.DataFrame({DATE_COLUMN: [support[0].isoformat()]}, index=["probe"]))
        _require(list(probe.columns) == manifest["feature_columns"], "feature schema disagrees with preprocessing")
    except ReleaseUnavailable:
        raise
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as error:
        raise ReleaseUnavailable("Model release is unreadable or invalid") from error
    version = {"model_version": manifest["model_id"], "artifact_sha256": manifest["artifact"]["sha256"],
               "feature_schema_version": manifest["feature_schema_version"],
               "calibration_version": manifest["calibration_version"]}
    return Release(version, probability, manifest, transformer, support)
