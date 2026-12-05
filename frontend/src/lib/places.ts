import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { linkedChance } from "../components/ModelPanel";
import { scoreProject, type Model, type ProjectInput } from "./model";
import type { ModelEstimate } from "./projects";

/** One Cupertino record from HCD APR Table A2 (ml/baseline/cupertino_map.json). Records under 5 homes are coarsened for privacy. */
const recordSchema = z.object({
  id: z.string(),
  label: z.string(),
  lat: z.number(),
  lon: z.number(),
  unit_category: z.string(),
  tenure: z.string().nullable(),
  homes: z.number(),
  affordable: z.number(),
  other_lower_income: z.number(),
  moderate: z.number(),
  market_rate: z.number(),
  density_bonus: z.boolean(),
  status: z.enum(["built", "permitted", "approved", "other"]),
  approved: z.string().nullable(),
  permit: z.string().nullable(),
  built: z.string().nullable(),
});
const fileSchema = z.object({ schema_version: z.literal(1), source: z.string(), privacy: z.string(), records: z.array(recordSchema) });
export type Place = z.infer<typeof recordSchema>;

export function usePlaces() {
  return useQuery({
    queryKey: ["cupertino-map"],
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}data/cupertino_map.json`);
      if (!res.ok) throw new Error(`Map data request failed (HTTP ${res.status})`);
      return fileSchema.parse(await res.json());
    },
  });
}

export type Kind = "built" | "permitted" | "waiting" | "low" | "mid" | "high";

/** Colour and words per kind. The three modeled kinds are bands of the model's chance that a permit is linked; the cut-offs are presentation only. */
export const KIND: Record<Kind, { label: string; color: string }> = {
  high: { label: "Modeled: permit link less likely", color: "#a4402a" },
  mid: { label: "Modeled: permit link uncertain", color: "#c98a1b" },
  low: { label: "Modeled: permit link more likely", color: "#3b7a6d" },
  waiting: { label: "Approved, no affordable homes to score", color: "#8a94a0" },
  permitted: { label: "Observed: permit on record", color: "#2e5f8a" },
  built: { label: "Observed: built", color: "#5b6f5a" },
};

export const inputFor = (p: Place): ProjectInput => ({
  unit_category: p.unit_category,
  owner: p.tenure === "Owner",
  li_units: Math.max(1, p.affordable),
  above_mod_units: p.market_rate,
  mod_units: p.moderate,
  density_bonus: p.density_bonus,
  li_ndr_units: p.other_lower_income,
  county: "SANTA CLARA",
});

/** Bands the rounded chance a permit is linked (same 5-point rounding as the Predict page). */
export function bandFor(estimate: ModelEstimate): Kind {
  const point = linkedChance(estimate).point;
  return point <= 30 ? "high" : point <= 45 ? "mid" : "low";
}

export function classify(p: Place, model: Model | undefined): { kind: Kind; est?: ModelEstimate } {
  if (p.status === "built") return { kind: "built" };
  if (p.status === "permitted") return { kind: "permitted" };
  if (p.affordable > 0 && model) {
    const est = scoreProject(model, inputFor(p));
    return { kind: bandFor(est), est };
  }
  return { kind: "waiting" };
}
