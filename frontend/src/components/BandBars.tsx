import { BAND_LABEL, int, pct } from "../lib/data";
import type { Cycle } from "../lib/schema";

/** Reported units against the RHNA target per income band. Bar is capped at the target; the text carries the exact ratio. */
export function BandBars({ cycle, bands }: { cycle: Cycle; bands?: readonly string[] }) {
  const rows = bands ? cycle.bands.filter((b) => bands.includes(b.band)) : cycle.bands;
  return (
    <div className="grid" style={{ gap: "var(--space-4)" }}>
      {rows.map((b) => {
        const share = b.target > 0 ? b.reported / b.target : 0;
        return (
          <div className="band-row" key={b.band}>
            <div className="band-head">
              <span>{BAND_LABEL[b.band]}</span>
              <span className="num">
                {int(b.reported)} of {int(b.target)} · {pct(share, 0)}
              </span>
            </div>
            <div
              className="track"
              role="img"
              aria-label={`${BAND_LABEL[b.band]}: ${int(b.reported)} units reported of ${int(b.target)} assigned`}
            >
              <div className="fill" style={{ ["--w" as string]: Math.min(1, share) }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
