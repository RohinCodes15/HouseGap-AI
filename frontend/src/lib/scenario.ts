import type { Snapshot } from "./schema";

/*
 * City-pipeline what-if. Every number is either Observed (snapshot) or the user's own assumption (Hypothetical).
 * No model is involved: the "starting chance" is a historical statewide rate, not a prediction.
 * PROVISIONAL: the real model/API contract (Codex C3/C4) does not exist yet; a modeled column will plug in beside these.
 */

export const MAX_ROWS = 20;
export const MIN_HOMES = 1;
export const MAX_HOMES = 5000;

export interface ScenarioRow {
  type: string;
  homes: number;
  /** Whole percent 0-100 chosen by the user, or null to keep the starting chance. */
  chance: number | null;
}

export interface TypeRate {
  type: string;
  /** Whole percent of statewide projects of this type with a linked building permit within 730 days. */
  startingPercent: number;
  n: number;
}

/** Observed historical rate per project type. A floor: "no linked permit" also includes permits never reported or matched. */
export function typeRates(s: Snapshot): TypeRate[] {
  return s.cohort.by_unit_cat.map((c) => ({ type: c.UNIT_CAT, startingPercent: Math.round((1 - c.stalled) * 100), n: c.n }));
}

export const effectiveChance = (row: ScenarioRow, rates: TypeRate[]): number =>
  row.chance ?? rates.find((r) => r.type === row.type)?.startingPercent ?? 0;

export const startingChance = (row: ScenarioRow, rates: TypeRate[]): number =>
  rates.find((r) => r.type === row.type)?.startingPercent ?? 0;

/** Expected lower-income homes with a building permit within 730 days: sum of homes times chance. A permit is not a completed home. */
export function expectedPermitted(rows: ScenarioRow[], chanceOf: (r: ScenarioRow) => number): number {
  return rows.reduce((n, r) => n + (r.homes * chanceOf(r)) / 100, 0);
}

/**
 * Exact distribution of permitted homes if each project independently gets a permit with its chance.
 * Index k holds P(total permitted homes = k). Independence is an assumption, not something the data supports.
 */
export function permittedDistribution(rows: ScenarioRow[], chanceOf: (r: ScenarioRow) => number): Float64Array {
  const total = rows.reduce((n, r) => n + r.homes, 0);
  let dist = new Float64Array(total + 1);
  dist[0] = 1;
  let reach = 0;
  for (const r of rows) {
    const p = chanceOf(r) / 100;
    const next = new Float64Array(total + 1);
    for (let k = 0; k <= reach; k++) {
      const mass = dist[k] ?? 0;
      if (mass === 0) continue;
      next[k] = (next[k] ?? 0) + mass * (1 - p);
      next[k + r.homes] = (next[k + r.homes] ?? 0) + mass * p;
    }
    reach += r.homes;
    dist = next;
  }
  return dist;
}

export function percentile(dist: Float64Array, q: number): number {
  let cum = 0;
  for (let k = 0; k < dist.length; k++) {
    cum += dist[k] ?? 0;
    if (cum >= q - 1e-12) return k;
  }
  return dist.length - 1;
}

export interface Outcome {
  expected: number;
  low: number;
  high: number;
}

const LOW_Q = 0.1;
const HIGH_Q = 0.9;

export function outcome(rows: ScenarioRow[], chanceOf: (r: ScenarioRow) => number): Outcome {
  const dist = permittedDistribution(rows, chanceOf);
  return { expected: expectedPermitted(rows, chanceOf), low: percentile(dist, LOW_Q), high: percentile(dist, HIGH_Q) };
}

export const remainingTarget = (target: number, reported: number): number => Math.max(0, target - reported);
export const shortfall = (remaining: number, permitted: number): number => Math.max(0, remaining - permitted);

/* URL state. Repeated `p=type|homes|chance` params; anything invalid is dropped, never repaired. */

export function parseScenario(params: URLSearchParams, knownTypes: string[]): ScenarioRow[] {
  const rows: ScenarioRow[] = [];
  for (const raw of params.getAll("p")) {
    if (rows.length >= MAX_ROWS) break;
    const [type, homesRaw, chanceRaw] = raw.split("|");
    const homes = Number(homesRaw);
    if (!type || !knownTypes.includes(type) || !Number.isInteger(homes) || homes < MIN_HOMES || homes > MAX_HOMES) continue;
    let chance: number | null = null;
    if (chanceRaw) {
      const c = Number(chanceRaw);
      if (Number.isInteger(c) && c >= 0 && c <= 100) chance = c;
    }
    rows.push({ type, homes, chance });
  }
  return rows;
}

export function writeScenario(params: URLSearchParams, rows: ScenarioRow[]): URLSearchParams {
  const next = new URLSearchParams(params);
  next.delete("p");
  for (const r of rows) next.append("p", `${r.type}|${r.homes}|${r.chance ?? ""}`);
  return next;
}
