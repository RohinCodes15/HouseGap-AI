import { useQuery } from "@tanstack/react-query";
import { snapshotSchema, type Cycle, type Snapshot } from "./schema";

const SNAPSHOT_URL = `${import.meta.env.BASE_URL}data/phase1-snapshot.json`;

export async function fetchSnapshot(url: string = SNAPSHOT_URL): Promise<Snapshot> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Snapshot request failed (HTTP ${res.status})`);
  const parsed = snapshotSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error("Snapshot did not match the expected shape; refusing to show it.");
  return parsed.data;
}

export function useSnapshot() {
  return useQuery({ queryKey: ["phase1-snapshot"], queryFn: () => fetchSnapshot(), staleTime: Infinity });
}

/** Very-low plus low bands: the lower-income target the product tracks. Plain sums, no modelling. */
export function lowerIncome(cycle: Cycle): { target: number; reported: number } {
  const lower = cycle.bands.filter((b) => b.band === "very_low" || b.band === "low");
  return {
    target: lower.reduce((n, b) => n + b.target, 0),
    reported: lower.reduce((n, b) => n + b.reported, 0),
  };
}

export const BAND_LABEL = {
  very_low: "Very low income",
  low: "Low income",
  moderate: "Moderate income",
  above_moderate: "Above moderate",
} as const;

export const CATEGORY_LABEL: Record<string, string> = {
  "5+": "5 or more homes",
  "2 to 4": "2 to 4 homes",
  SFA: "Single-family attached",
  SFD: "Single-family detached",
  MH: "Mobile home",
  ADU: "Accessory dwelling unit",
};
export const categoryLabel = (code: string): string => CATEGORY_LABEL[code] ?? code;

/** Categories with fewer projects than this are flagged as small samples in the UI. */
export const SMALL_SAMPLE_N = 100;

export const int =(n: number): string => n.toLocaleString("en-US");
export const pct = (share: number, digits = 1): string => `${(share * 100).toFixed(digits)}%`;
export const dateLabel = (iso: string): string =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export function csvDownloadHref(header: string[], rows: (string | number)[][]): string {
  const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
  const body = [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  return `data:text/csv;charset=utf-8,${encodeURIComponent(body)}`;
}
