import type { Filters, Status } from "./filters";
import type { ProjectRecord } from "./projects";
import type { Snapshot } from "./schema";

/** One shape for both real sources, so list, table, detail and map never branch on where a row came from. */
export interface ExplorerRow {
  key: string;
  source: "export" | "case_study";
  jurisdiction: string;
  entitled: string;
  year: number;
  category: string;
  units: number;
  /** Null when the record cannot say (case-study rows cannot tell "window open"). */
  status: Status | null;
  location: { lat: number; lng: number; precision: "exact" | "coarse" } | null;
  record: ProjectRecord | null;
}

export function rowsFromExport(records: ProjectRecord[]): ExplorerRow[] {
  return records.map((r) => ({
    key: r.id,
    source: "export",
    jurisdiction: r.jurisdiction,
    entitled: r.entitled,
    year: Number(r.entitled.slice(0, 4)),
    category: r.unit_category,
    units: r.lower_income_units,
    status: r.status,
    location: r.location,
    record: r,
  }));
}

/** The only real project rows in the Phase 1 snapshot: Cupertino's three historical APR events. No ids, no coordinates. */
export function rowsFromCaseStudy(s: Snapshot): ExplorerRow[] {
  return s.cohort.cupertino.map((c, i) => ({
    key: `cupertino-${c.entitled.slice(0, 10)}-${i}`,
    source: "case_study",
    jurisdiction: "Cupertino",
    entitled: c.entitled,
    year: Number(c.entitled.slice(0, 4)),
    category: c.unit_category,
    units: c.lower_income_units,
    status: c.no_linked_permit ? "no_link" : "linked",
    location: null,
    record: null,
  }));
}

/** Pure filter. Rows whose status is unknown never match a status filter, so nothing is guessed. */
export function filterRows(rows: ExplorerRow[], f: Filters): ExplorerRow[] {
  const q = f.q.toLowerCase();
  return rows.filter(
    (r) =>
      (!q || r.jurisdiction.toLowerCase().includes(q)) &&
      (f.from === null || r.year >= f.from) &&
      (f.to === null || r.year <= f.to) &&
      (f.types.length === 0 || f.types.includes(r.category)) &&
      (f.status === null || r.status === f.status) &&
      (f.minHomes === null || r.units >= f.minHomes),
  );
}

/** Marker size from lower-income units on a square-root scale, clamped so one huge project cannot swamp the map. */
export function markSize(units: number, min = 24, max = 44): number {
  return Math.min(max, Math.max(min, min + Math.sqrt(Math.max(units, 0)) * 1.1));
}

export interface PointFeature {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: { key: string; units: number; status: Status | null };
}

export function toGeoJson(rows: ExplorerRow[]): { type: "FeatureCollection"; features: PointFeature[] } {
  const features: PointFeature[] = [];
  for (const r of rows) {
    if (!r.location) continue;
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [r.location.lng, r.location.lat] },
      properties: { key: r.key, units: r.units, status: r.status },
    });
  }
  return { type: "FeatureCollection", features };
}
