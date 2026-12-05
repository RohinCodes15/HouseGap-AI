import type { ModelEstimate } from "../lib/projects";
import { pct, permitChance, RISK_LABEL, riskBand } from "../lib/format";

/** The model's answer for one project, in plain words: risk band, chance, range and the top reasons. */
export function Result({ est, compact = false, level = 2 }: { est: ModelEstimate; compact?: boolean; level?: 2 | 4 }) {
  const H = level === 2 ? "h2" : "h4";
  const band = riskBand(est.p_no_linked_permit);
  const reasons = [...est.contributions].filter((c) => Math.abs(c.effect) >= 0.01).sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  const shown = reasons.slice(0, compact ? 3 : 5);
  const max = Math.max(...shown.map((c) => Math.abs(c.effect)), 0.0001);
  return (
    <div className={`result ${band}`}>
      <p className="band">{RISK_LABEL[band]}</p>
      <p className="big">{pct(est.p_no_linked_permit)} chance of no building permit within two years</p>
      <p className="muted">
        Likely range {pct(est.interval_low)} to {pct(est.interval_high)}. Put the other way: about a {pct(permitChance(est.p_no_linked_permit))} chance
        a permit is on record.
      </p>
      {shown.length > 0 && (
        <>
          <H className="reasons-h">Main reasons</H>
          <ul className="reasons">
            {shown.map((c) => (
              <li key={c.feature}>
                <span className="r-label">{c.label}</span>
                <span className="r-bar" aria-hidden="true">
                  <span className={c.effect > 0 ? "up" : "down"} style={{ width: `${(Math.abs(c.effect) / max) * 100}%` }} />
                </span>
                <span className="r-dir">{c.effect > 0 ? "raises risk" : "lowers risk"}</span>
              </li>
            ))}
          </ul>
          {!compact && <p className="source">Reasons are patterns in past projects, not proven causes.</p>}
        </>
      )}
    </div>
  );
}
