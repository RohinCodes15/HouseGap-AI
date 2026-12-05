/** Authoritative what-if arithmetic. Display animation lives in the component and never feeds back into these numbers. */
export interface ScenarioInput {
  /** Lower-income homes in the project, as entered. */
  homes: number;
  /** Chance a permit is linked, whole percent, as shown on the result panel. */
  baselinePct: number;
  /** The chance the user chose to test, whole percent. */
  hypotheticalPct: number;
}

export interface ScenarioResult {
  baselineHomes: number;
  hypotheticalHomes: number;
  /** Hypothetical minus baseline, in homes. Positive means more homes expected to have a linked permit. */
  deltaHomes: number;
  deltaPoints: number;
}

const clampPct = (v: number): number => Math.min(100, Math.max(0, v));

export const expectedHomes = (homes: number, pct: number): number => (Math.max(0, homes) * clampPct(pct)) / 100;

export function runScenario({ homes, baselinePct, hypotheticalPct }: ScenarioInput): ScenarioResult {
  const baselineHomes = expectedHomes(homes, baselinePct);
  const hypotheticalHomes = expectedHomes(homes, hypotheticalPct);
  return {
    baselineHomes,
    hypotheticalHomes,
    deltaHomes: hypotheticalHomes - baselineHomes,
    deltaPoints: clampPct(hypotheticalPct) - clampPct(baselinePct),
  };
}
