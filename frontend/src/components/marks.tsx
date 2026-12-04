import type { Status } from "../lib/filters";

type MarkKind = Status | "unknown";

/** Shape, not colour, carries the outcome: solid disc, ring, dotted ring, and a faint ring for "cannot tell". Raw SVG paths for use outside React too. */
export const MARK_PATHS: Record<MarkKind, string> = {
  linked: '<circle cx="12" cy="12" r="10" fill="currentColor"/>',
  no_link: '<circle cx="12" cy="12" r="8.5" fill="var(--color-surface)" stroke="currentColor" stroke-width="3"/>',
  open: '<circle cx="12" cy="12" r="8.5" fill="var(--color-surface)" stroke="currentColor" stroke-width="3" stroke-dasharray="2.4 3"/>',
  unknown: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/>',
};

export const MARK_LABEL: Record<MarkKind, string> = {
  linked: "Permit linked",
  no_link: "No linked permit in 730 days",
  open: "730-day window still open",
  unknown: "Outcome not stated",
};

export function Mark({ kind, size = 18 }: { kind: MarkKind; size?: number }) {
  return (
    <svg className="mark" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: MARK_PATHS[kind] }} />
  );
}

/** Legend for both the map and the list: the same three marks, with words. */
export function MarkLegend() {
  const kinds: MarkKind[] = ["linked", "no_link", "open"];
  return (
    <ul className="legend" aria-label="Legend">
      {kinds.map((k) => (
        <li key={k}>
          <Mark kind={k} />
          <span>{MARK_LABEL[k]}</span>
        </li>
      ))}
      <li className="small muted">Mark size grows with lower-income homes. Positions are approximate areas, never addresses.</li>
    </ul>
  );
}
