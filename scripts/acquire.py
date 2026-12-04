"""Download pinned HCD/CKAN resources, record sha256 + CKAN metadata in data/raw/MANIFEST.json."""
import hashlib, json, sys, urllib.request
from datetime import datetime, timezone
from common import CKAN, RAW, RESOURCES

TIMEOUT = 300


def fetch_json(url):
    with urllib.request.urlopen(url, timeout=TIMEOUT) as r:
        return json.load(r)["result"]


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main(force=False):
    RAW.mkdir(parents=True, exist_ok=True)
    pkgs, entries = {}, {}
    for name, (slug, rid) in RESOURCES.items():
        pkg = pkgs.setdefault(slug, fetch_json(CKAN + slug))
        res = next((r for r in pkg["resources"] if r["id"] == rid), None)
        if res is None:
            sys.exit(f"resource {rid} missing from dataset {slug}")
        dest = RAW / name
        if force or not dest.exists():
            urllib.request.urlretrieve(res["url"], dest)
        entries[name] = {
            "dataset": slug, "resource_id": rid, "url": res["url"],
            "license": pkg.get("license_title"),
            "dataset_metadata_modified": pkg.get("metadata_modified"),
            "resource_last_modified": res.get("last_modified"),
            "bytes": dest.stat().st_size, "sha256": sha256(dest),
        }
        print(f"{name}: {entries[name]['bytes']:,} bytes  sha256={entries[name]['sha256'][:12]}")
    manifest = {"retrieved_utc": datetime.now(timezone.utc).isoformat(), "files": entries}
    (RAW / "MANIFEST.json").write_text(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main(force="--force" in sys.argv)
