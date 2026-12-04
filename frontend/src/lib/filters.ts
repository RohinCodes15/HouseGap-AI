import { categoryLabel } from "./data";

export const STATUSES = ["linked", "no_link", "open"] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<Status, string> = {
  linked: "Permit linked",
  no_link: "No linked permit in 730 days",
  open: "Window still open",
};

export interface Filters {
  q: string;
  from: number | null;
  to: number | null;
  types: string[];
  status: Status | null;
  minHomes: number | null;
}

export interface FilterOptions {
  years: number[];
  categories: string[];
}

export const EMPTY_FILTERS: Filters = { q: "", from: null, to: null, types: [], status: null, minHomes: null };

const MAX_Q = 60;
const MAX_HOMES = 100_000;

function pickYear(raw: string | null, years: number[]): number | null {
  const n = Number(raw);
  return raw !== null && years.includes(n) ? n : null;
}

/** Reads filters from the address, ignoring anything that is not a known option, so a hand-edited URL cannot break the page. */
export function parseFilters(params: URLSearchParams, opts: FilterOptions): Filters {
  let from = pickYear(params.get("from"), opts.years);
  let to = pickYear(params.get("to"), opts.years);
  if (from !== null && to !== null && from > to) [from, to] = [to, from];
  const status = params.get("status");
  const minRaw = Number(params.get("min"));
  const types = (params.get("types") ?? "").split(",").filter((t) => opts.categories.includes(t));
  return {
    q: (params.get("q") ?? "").trim().slice(0, MAX_Q),
    from,
    to,
    types: [...new Set(types)],
    status: STATUSES.find((s) => s === status) ?? null,
    minHomes: Number.isInteger(minRaw) && minRaw >= 1 && minRaw <= MAX_HOMES ? minRaw : null,
  };
}

export function toParams(f: Filters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.from !== null) p.set("from", String(f.from));
  if (f.to !== null) p.set("to", String(f.to));
  if (f.types.length) p.set("types", f.types.join(","));
  if (f.status) p.set("status", f.status);
  if (f.minHomes !== null) p.set("min", String(f.minHomes));
  return p;
}

export interface Chip {
  key: string;
  label: string;
  remove: (f: Filters) => Filters;
}

export function chips(f: Filters): Chip[] {
  const out: Chip[] = [];
  if (f.q) out.push({ key: "q", label: `Place: ${f.q}`, remove: (x) => ({ ...x, q: "" }) });
  if (f.from !== null || f.to !== null) {
    const label = f.from !== null && f.to !== null ? `Approved ${f.from} to ${f.to}` : f.from !== null ? `Approved from ${f.from}` : `Approved up to ${f.to}`;
    out.push({ key: "years", label, remove: (x) => ({ ...x, from: null, to: null }) });
  }
  for (const t of f.types) {
    out.push({ key: `type-${t}`, label: categoryLabel(t), remove: (x) => ({ ...x, types: x.types.filter((y) => y !== t) }) });
  }
  if (f.status) out.push({ key: "status", label: STATUS_LABEL[f.status], remove: (x) => ({ ...x, status: null }) });
  if (f.minHomes !== null) out.push({ key: "min", label: `At least ${f.minHomes} lower-income homes`, remove: (x) => ({ ...x, minHomes: null }) });
  return out;
}
