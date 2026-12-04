import { BAND_LABEL, int, pct } from "../lib/data";
import type { Cycle } from "../lib/schema";

function Row({ label, reported, target, previous = false }: { label: string; reported: number; target: number; previous?: boolean }) {
  const share = target > 0 ? reported / target : 0;
  return (
    <div className="cmp-row">
      <span className="cmp-label small">{label}</span>
      <span className="track" role="img" aria-label={`${label}: ${int(reported)} reported of ${int(target)} assigned`}>
        <span className={previous ? "fill prev" : "fill"} style={{ ["--w" as string]: Math.min(1, share) }} />
      </span>
      <span className="num small">
        {int(reported)} / {int(target)} · {pct(share, 0)}
      </span>
    </div>
  );
}

/** 5th and 6th cycle side by side, per income band. Bars are capped at the target; text keeps the exact ratio. */
export function CycleCompare({ c5, c6 }: { c5: Cycle; c6: Cycle }) {
  return (
    <div className="grid" style={{ gap: "var(--space-5)" }}>
      {c6.bands.map((b) => {
        const prev = c5.bands.find((x) => x.band === b.band);
        return (
          <div key={b.band} className="band-row">
            <div className="band-head"><span>{BAND_LABEL[b.band]}</span></div>
            {prev && <Row label="5th cycle" reported={prev.reported} target={prev.target} previous />}
            <Row label="6th cycle" reported={b.reported} target={b.target} />
          </div>
        );
      })}
    </div>
  );
}
