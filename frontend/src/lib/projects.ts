import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

/*
 * PROVISIONAL frontend proposal (docs/frontend-plan.md section 10), not a backend contract.
 * Codex task C1 has not delivered api/exports/projects.json. Field names will change to match the real export.
 * Until then the app gets a real 404 and shows the unavailable state; no placeholder file exists.
 */

const MIN_UNITS_FOR_EXACT_LOCATION = 5;

export const modelEstimateSchema = z
  .object({
    model_version: z.string().min(1),
    /** Estimated chance of no linked building permit within 730 days. */
    p_no_linked_permit: z.number().min(0).max(1),
    interval_low: z.number().min(0).max(1),
    interval_high: z.number().min(0).max(1),
    interval_method: z.string().min(1),
    comparable_training_n: z.number().int().nonnegative(),
    contributions: z.array(z.object({ feature: z.string(), label: z.string(), effect: z.number() })),
  })
  .refine((m) => m.interval_low <= m.p_no_linked_permit && m.p_no_linked_permit <= m.interval_high, {
    message: "estimate must lie inside its interval",
  });
export type ModelEstimate = z.infer<typeof modelEstimateSchema>;

const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  precision: z.enum(["exact", "coarse"]),
});

export const projectRecordSchema = z
  .object({
    id: z.string().min(1),
    jurisdiction: z.string().min(1),
    entitled: z.string().min(10),
    unit_category: z.string().min(1),
    lower_income_units: z.number().int().nonnegative(),
    status: z.enum(["linked", "no_link", "open"]),
    location: locationSchema.nullable(),
    linkage: z
      .object({ tier: z.enum(["tracking_id", "apn", "address"]), matched_on: z.string(), permit_date: z.string().nullable() })
      .nullable(),
    geocode_score: z.number().min(0).max(100).nullable(),
    model: modelEstimateSchema.nullable().optional(),
  })
  // Privacy guard: small projects must arrive coarsened. Refuse the whole export rather than draw an exact point.
  .refine((p) => !p.location || p.lower_income_units >= MIN_UNITS_FOR_EXACT_LOCATION || p.location.precision === "coarse", {
    message: "project under 5 units has an exact location",
  });
export type ProjectRecord = z.infer<typeof projectRecordSchema>;

export const projectsExportSchema = z.object({
  provenance: z.literal("observed"),
  as_of: z.string(),
  snapshot_id: z.string(),
  records: z.array(projectRecordSchema),
});
export type ProjectsExport = z.infer<typeof projectsExportSchema>;

export type ProjectsResult = { status: "unavailable" } | { status: "ready"; data: ProjectsExport };

const PROJECTS_URL = `${import.meta.env.BASE_URL}data/projects.json`;

/** 404 or an HTML fallback page means "not delivered yet". Anything else malformed is an error, never shown. */
export async function fetchProjects(url: string = PROJECTS_URL): Promise<ProjectsResult> {
  const res = await fetch(url);
  if (res.status === 404) return { status: "unavailable" };
  if (!res.ok) throw new Error(`Project export request failed (HTTP ${res.status})`);
  if (!(res.headers.get("content-type") ?? "").includes("json")) return { status: "unavailable" };
  const parsed = projectsExportSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error("Project export did not match the expected shape; refusing to show it.");
  return { status: "ready", data: parsed.data };
}

export function useProjects() {
  return useQuery({ queryKey: ["projects-export"], queryFn: () => fetchProjects(), staleTime: Infinity });
}
