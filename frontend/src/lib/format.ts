export const int = (n: number): string => n.toLocaleString("en-US");
export const pct = (share: number, digits = 0): string => `${(share * 100).toFixed(digits)}%`;

/** Chance a permit is linked within two years, from the model's "no permit" probability. */
export const permitChance = (pNoPermit: number): number => 1 - pNoPermit;

export type Risk = "high" | "medium" | "low";
/** Plain-language band for the chance of NO permit within two years. Cut-offs are presentation only, not tuned. */
export function riskBand(pNoPermit: number): Risk {
  if (pNoPermit >= 0.75) return "high";
  if (pNoPermit >= 0.55) return "medium";
  return "low";
}
export const RISK_LABEL: Record<Risk, string> = { high: "High risk", medium: "Medium risk", low: "Lower risk" };
