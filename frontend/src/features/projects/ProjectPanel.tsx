import { useEffect, useRef } from "react";
import { ModelEstimatePanel } from "../../components/ModelPanel";
import { Mark, MARK_LABEL } from "../../components/marks";
import { Notice } from "../../components/Panels";
import { Provenance } from "../../components/Provenance";
import { categoryLabel, dateLabel, int } from "../../lib/data";
import type { ExplorerRow } from "../../lib/explorer";

const TIER_LABEL = { tracking_id: "Tracking ID", apn: "Parcel number (APN)", address: "Street address (weakest)" } as const;

export function ProjectPanel({ row, onClose }: { row: ExplorerRow; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Focus moves to the panel when it opens or the selection changes; Escape and Close hand it back to the opener.
  useEffect(() => heading.current?.focus(), [row.key]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const r = row.record;
  const kind = row.status ?? "unknown";
  return (
    <section className="panel project-panel" aria-labelledby="pp-h">
      <div className="panel-title">
        <h2 id="pp-h" ref={heading} tabIndex={-1} className="card-title">
          {row.jurisdiction}, approved {dateLabel(row.entitled)}
        </h2>
        <button type="button" className="btn ghost small" onClick={onClose}>
          Close
        </button>
      </div>
      <Provenance kind="observed" source="HCD Annual Progress Reports, Table A2" />
      <Notice neutral>
        This record may be incomplete. &ldquo;No linked permit&rdquo; can also mean a permit was never reported or never matched.
      </Notice>
      <dl className="facts">
        <div><dt>Project type</dt><dd>{categoryLabel(row.category)}</dd></div>
        <div><dt>Lower-income homes</dt><dd className="num">{int(row.units)}</dd></div>
        <div>
          <dt>Outcome in the records</dt>
          <dd className="card-status"><Mark kind={kind} />{MARK_LABEL[kind]}</dd>
        </div>
        <div>
          <dt>How the permit was matched</dt>
          <dd>
            {r?.linkage
              ? `${TIER_LABEL[r.linkage.tier]}: ${r.linkage.matched_on}${r.linkage.permit_date ? `, permit ${dateLabel(r.linkage.permit_date)}` : ""}`
              : "Not stated in the data available here"}
          </dd>
        </div>
        <div>
          <dt>Location</dt>
          <dd>{r?.location ? `Approximate area (${r.location.precision === "coarse" ? "coarsened" : "exact, 5+ homes"})` : "No location in the data available here"}</dd>
        </div>
        {r?.geocode_score != null && <div><dt>Geocode score</dt><dd className="num">{r.geocode_score}</dd></div>}
      </dl>
      <h3 className="sub-title">Model estimate</h3>
      <ModelEstimatePanel estimate={r?.model} />
    </section>
  );
}
