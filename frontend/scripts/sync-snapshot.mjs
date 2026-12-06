// Copies a subset of Phase 1 evidence into public/data/phase1-snapshot.json.
// Read-only on ../reports and ../data. Fails loudly if a source is missing or malformed.
// Superseded by Codex C1 exports (api/exports/*.json) when those are marked READY FOR CLAUDE.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const metricsPath = "reports/feasibility_metrics.json";
const manifestPath = "data/raw/MANIFEST.json";

function read(rel) {
  try {
    return readFileSync(resolve(root, rel));
  } catch (cause) {
    throw new Error(`sync-snapshot: cannot read ${rel}. Run the Phase 1 scripts first.`, { cause });
  }
}
function need(obj, key, where) {
  if (obj?.[key] === undefined) throw new Error(`sync-snapshot: missing ${where}.${key}`);
  return obj[key];
}

const metricsBuf = read(metricsPath);
const metrics = JSON.parse(metricsBuf);
const manifest = JSON.parse(read(manifestPath));
const cohort = need(metrics, "cohort", "metrics");
const rhna = need(metrics, "rhna_jurisdiction_level_alternative", "metrics");

const file = (name) => {
  const f = need(manifest.files, name, "manifest.files");
  return { license: f.license, resource_last_modified: f.resource_last_modified, sha256: f.sha256 };
};

function pickCycle(c) {
  const bands = [
    ["very_low", "VLI"],
    ["low", "LI"],
    ["moderate", "MOD"],
    ["above_moderate", "ABOVE MOD"],
  ];
  return {
    planning_period: need(c, "Planning Period", "cycle"),
    bands: bands.map(([band, k]) => ({
      band,
      target: need(c, `RHNA ${k}`, "cycle"),
      reported: need(c, `${k} UNITS`, "cycle"),
    })),
  };
}

const snapshot = {
  schema_version: 1,
  source: {
    metrics_path: metricsPath,
    metrics_sha256: createHash("sha256").update(metricsBuf).digest("hex"),
    manifest_path: manifestPath,
    retrieved_utc: need(manifest, "retrieved_utc", "manifest"),
    files: {
      apr_table_a2: file("tablea2.csv"),
      rhna_cycle5: file("rhna_progress_5.csv"),
      rhna_cycle6: file("rhna_progress_6.csv"),
    },
  },
  cohort: {
    events_total: need(cohort, "events_total", "cohort"),
    events_labelled: need(cohort, "events_labelled", "cohort"),
    stalled_share_primary: need(cohort, "stalled_share_primary", "cohort"),
    permit_resolved_share: need(cohort, "permit_resolved_share", "cohort"),
    by_entitlement_year: need(cohort, "by_entitlement_year", "cohort"),
    by_unit_cat: need(cohort, "by_unit_cat", "cohort"),
    median_days_to_permit_resolved: need(cohort, "median_days_to_permit_resolved", "cohort"),
    units_weighted_stalled_share: need(cohort, "units_weighted_stalled_share", "cohort"),
    jurisdictions_with_labelled: need(cohort, "jurisdictions_with_labelled", "cohort"),
    jurisdictions_with_3plus: need(cohort, "jurisdictions_with_3plus", "cohort"),
    test_year_projects: need(cohort, "test_year_projects", "cohort"),
    holdout_county_projects: need(cohort, "holdout_county_projects", "cohort"),
    holdout_county_stalled_share: need(cohort, "holdout_county_stalled_share", "cohort"),
    cupertino: need(cohort, "cupertino", "cohort").map((r) => ({
      entitled: String(need(r, "ent", "cupertino")).slice(0, 10),
      unit_category: need(r, "UNIT_CAT", "cupertino"),
      lower_income_units: need(r, "li_dr_units", "cupertino"),
      no_linked_permit: need(r, "stalled_hi", "cupertino") === 1,
    })),
  },
  rhna: {
    cycle5_jurisdictions: need(rhna, "cycle5_jurisdictions", "rhna"),
    cycle5_met_both_share: need(rhna, "cycle5_met_both_VLI_and_LI_share", "rhna"),
    cupertino_cycle5: pickCycle(need(rhna, "cupertino_cycle5", "rhna")),
    cupertino_cycle6: pickCycle(need(rhna, "cupertino_cycle6", "rhna")),
  },
};

const out = resolve(root, "frontend/public/data/phase1-snapshot.json");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(snapshot, null, 2) + "\n");
console.log(`sync-snapshot: wrote ${out}`);

// Optional Codex C1 export. Copied untouched when present; the app validates it (including the
// coarsened-location rule) before showing anything. Absent export removes any stale copy, so the app sees a real 404.
for (const [src, name] of [
  ["ml/baseline/cupertino_peers.json", "peers.json"],
  ["ml/baseline/cupertino_map.json", "cupertino_map.json"],
  ["ml/baseline/cupertino_lihtc.json", "cupertino_lihtc.json"],
  ["api/exports/model.json", "model.json"],
  ["reports/model_evaluation.json", "model_evaluation.json"],
]) {
  const from = resolve(root, src);
  const to = resolve(root, "frontend/public/data", name);
  if (existsSync(from)) {
    copyFileSync(from, to);
    console.log(`sync-snapshot: copied ${src}`);
  } else {
    rmSync(to, { force: true });
    console.log(`sync-snapshot: no ${src}; the app will show that feature as unavailable`);
  }
}

// maplibre-gl 6 runs its worker as a module that imports a shared chunk next to it; serve both as static files.
const mlDir = resolve(root, "frontend/public/maplibre");
mkdirSync(mlDir, { recursive: true });
for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) {
  copyFileSync(resolve(root, "frontend/node_modules/maplibre-gl/dist", f), resolve(mlDir, f));
}
console.log("sync-snapshot: copied maplibre worker");
