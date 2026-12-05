import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { riskBand, type Risk } from "./format";
import { scoreProject, type Model, type ProjectInput } from "./model";
import type { ModelEstimate } from "./projects";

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
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}data/cupertino_map.json`);
      if (!res.ok) throw new Error(`Map data request failed (HTTP ${res.status})`);
      return fileSchema.parse(await res.json());
    },
  });
}

/** What the map colour means. Only approved affordable projects still waiting for a permit get a model risk. */
export type Kind = "built" | "permitted" | "waiting" | `risk-${Risk}`;

export const KIND: Record<Kind, { label: string; color: string }> = {
  "risk-high": { label: "Affordable, waiting for permit: high risk", color: "#c0392b" },
  "risk-medium": { label: "Affordable, waiting for permit: medium risk", color: "#e67e22" },
  "risk-low": { label: "Affordable, waiting for permit: lower risk", color: "#d4ac0d" },
  waiting: { label: "Approved, waiting for permit", color: "#8e99a4" },
  permitted: { label: "Permit issued (being built)", color: "#2471a3" },
  built: { label: "Built", color: "#1e8449" },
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

export function classify(p: Place, model: Model | undefined): { kind: Kind; est?: ModelEstimate } {
  const est = model ? scoreProject(model, inputFor(p)) : undefined;
  if (p.status === "built") return { kind: "built", est };
  if (p.status === "permitted") return { kind: "permitted", est };
  if (p.affordable > 0 && est) return { kind: `risk-${riskBand(est.p_no_linked_permit)}`, est };
  return { kind: "waiting", est };
}
