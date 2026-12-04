import { z } from "zod";

const fileSource = z.object({
  license: z.string(),
  resource_last_modified: z.string(),
  sha256: z.string().length(64),
});

const band = z.object({
  band: z.enum(["very_low", "low", "moderate", "above_moderate"]),
  target: z.number().int().nonnegative(),
  reported: z.number().int().nonnegative(),
});

const cycle = z.object({ planning_period: z.string(), bands: z.array(band).length(4) });

export const snapshotSchema = z.object({
  schema_version: z.literal(1),
  source: z.object({
    metrics_path: z.string(),
    metrics_sha256: z.string().length(64),
    manifest_path: z.string(),
    retrieved_utc: z.string(),
    files: z.object({ apr_table_a2: fileSource, rhna_cycle5: fileSource, rhna_cycle6: fileSource }),
  }),
  cohort: z.object({
    events_total: z.number().int(),
    events_labelled: z.number().int(),
    stalled_share_primary: z.number().min(0).max(1),
    permit_resolved_share: z.object({
      own_tracking_id_only: z.number(),
      apn_tier: z.number(),
      hi_union: z.number(),
      lo_union_with_address: z.number(),
    }),
    by_entitlement_year: z.array(
      z.object({ ent_year: z.number().int(), n: z.number().int(), stalled: z.number().min(0).max(1) }),
    ),
    by_unit_cat: z.array(
      z.object({ UNIT_CAT: z.string(), n: z.number().int(), stalled: z.number(), units: z.number() }),
    ),
    median_days_to_permit_resolved: z.number(),
    units_weighted_stalled_share: z.number().min(0).max(1),
    jurisdictions_with_labelled: z.number().int(),
    jurisdictions_with_3plus: z.number().int(),
    test_year_projects: z.number().int(),
    holdout_county_projects: z.number().int(),
    holdout_county_stalled_share: z.number(),
    cupertino: z.array(
      z.object({
        entitled: z.string(),
        unit_category: z.string(),
        lower_income_units: z.number(),
        no_linked_permit: z.boolean(),
      }),
    ),
  }),
  rhna: z.object({
    cycle5_jurisdictions: z.number().int(),
    cycle5_met_both_share: z.number().min(0).max(1),
    cupertino_cycle5: cycle,
    cupertino_cycle6: cycle,
  }),
});

export type Snapshot = z.infer<typeof snapshotSchema>;
export type Cycle = z.infer<typeof cycle>;
export type CycleBand = z.infer<typeof band>;
