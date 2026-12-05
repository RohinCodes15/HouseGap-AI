import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

/** Cupertino vs the other Santa Clara County jurisdictions. Built by ml/baseline/cupertino_peers.py; no model involved. */
const PEERS_URL = `${import.meta.env.BASE_URL}data/peers.json`;

const share = z.number().min(0).nullable();

const cycleSchema = z.object({
  planning_period: z.string(),
  measure: z.string(),
  rows: z.array(z.object({ jurisdiction: z.string(), permitted: z.number().int(), target: z.number().int(), share: share })),
  focus_rank: z.number().int(),
  of: z.number().int(),
  peer_median_share: share,
});

export const peersSchema = z.object({
  schema_version: z.literal(1),
  label_note: z.string(),
  focus: z.string(),
  rhna: z.object({ cycle5: cycleSchema, cycle6: cycleSchema }),
  projects_2018_2023: z.array(
    z.object({
      jurisdiction: z.string(),
      approved_projects: z.number().int(),
      approved_lower_income_homes: z.number().int(),
      largest_project_homes: z.number().int(),
      largest_project_share: share,
      median_project_homes: z.number().nullable(),
      density_bonus_share: share,
      rental_share: share,
      labelled_projects: z.number().int(),
      no_permit_730d_share: share,
      median_days_to_permit: z.number().nullable(),
    }),
  ),
  focus_projects: z.array(
    z.object({
      entitled: z.string(),
      address: z.string(),
      unit_category: z.string(),
      tenure: z.string(),
      lower_income_homes: z.number().int(),
      moderate_homes: z.number().int(),
      market_rate_homes: z.number().int(),
      other_lower_income_homes: z.number().int(),
      density_bonus: z.boolean(),
      no_permit_730d: z.boolean(),
    }),
  ),
  statewide: z.object({
    scope: z.string(),
    by_size: z.array(z.object({ lower_income_homes: z.string(), projects: z.number().int(), no_permit_730d_share: share })),
    by_tenure: z.array(z.object({ tenure: z.string(), projects: z.number().int(), no_permit_730d_share: share })),
  }),
});
export type Peers = z.infer<typeof peersSchema>;

export async function fetchPeers(url: string = PEERS_URL): Promise<Peers> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Peer comparison request failed (HTTP ${res.status})`);
  const parsed = peersSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error("Peer comparison did not match the expected shape; refusing to show it.");
  return parsed.data;
}

export function usePeers() {
  return useQuery({ queryKey: ["peers"], queryFn: () => fetchPeers(), staleTime: Infinity });
}

export const placeName = (s: string): string =>
  s.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase()).replace("Santa Clara County", "Unincorporated county");
