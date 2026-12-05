import type { ModelEstimate } from "../lib/projects";
import { int } from "../lib/data";
import { Provenance } from "./Provenance";
import { StateBlock } from "./StateBlock";

/** Provisional: below this many comparable training projects the point estimate is hidden and only the range is drawn. */
export const FEW_COMPARABLES_N = 30;
const TOP_FACTORS = 5;
const ROUND_TO = 5;

const roundPct = (share: number): number => Math.min(100, Math.max(0, Math.round((share * 100) / ROUND_TO) * ROUND_TO));

/**
 * The model's target is "no linked permit in 730 days". Officials read "chance a permit is linked", so the interval is
 * flipped here, in one place. Values are rounded to the nearest 5 points so the display never implies false precision.
 */
export function linkedChance(m: Pick<ModelEstimate, "p_no_linked_permit" | "interval_low" | "interval_high">) {
  return {
    point: roundPct(1 - m.p_no_linked_permit),
    low: roundPct(1 - m.interval_high),
    high: roundPct(1 - m.interval_low),
  };
}

export function RiskInterval({ estimate }: { estimate: ModelEstimate }) {
  const { point, low, high } = linkedChance(estimate);
  const few = estimate.comparable_training_n < FEW_COMPARABLES_N;
  const label = `Estimated chance a permit is linked within 730 days: ${low}% to ${high}%${few ? "" : `, most likely about ${point}%`}`;
  return (
    <div className="risk">
      <p key={`${low}-${high}`} className="risk-range num" role="status">
        {low === high ? `About ${low}%` : `${low}% to ${high}%`}
      </p>
      <p className="small muted">estimated chance a permit is linked within 730 days</p>
      <div className="risk-track" role="img" aria-label={label}>
        <span className="risk-band" style={{ left: `${low}%`, width: `${Math.max(high - low, 1)}%` }} />
        {!few && <span className="risk-tick" style={{ left: `${point}%` }} />}
      </div>
      <div className="risk-scale small muted num" aria-hidden="true">
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>
      <p className="small">
        Based on <b className="num">{int(estimate.comparable_training_n)}</b> comparable statewide projects.{" "}
        {few && "Few comparables, so only a range is shown."}
      </p>
      <p className="small muted">Range method: {estimate.interval_method}. This is an estimate, not a decision.</p>
    </div>
  );
}

export function ContributionBars({ contributions }: { contributions: ModelEstimate["contributions"] }) {
  const ranked = [...contributions].sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  const top = ranked.slice(0, TOP_FACTORS);
  const rest = ranked.slice(TOP_FACTORS).reduce((n, c) => n + c.effect, 0);
  const rows = ranked.length > TOP_FACTORS ? [...top, { feature: "other", label: "All other factors combined", effect: rest }] : top;
  const max = Math.max(...rows.map((r) => Math.abs(r.effect)), Number.EPSILON);
  return (
    <div>
      <p className="small muted">Factors the model weighed. They are associations in past projects, not causes.</p>
      <ul className="contrib">
        {rows.map((r) => (
          <li key={r.feature}>
            <span className="contrib-label">{r.label}</span>
            <span className="contrib-axis" aria-hidden="true">
              <span
                className={r.effect >= 0 ? "contrib-bar up" : "contrib-bar down"}
                style={{ ["--w" as string]: Math.abs(r.effect) / max }}
              />
            </span>
            <span className="contrib-dir small">{r.effect >= 0 ? "raises chance of no permit" : "lowers chance of no permit"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Today every record's estimate is absent, so this renders the unavailable state and no numbers. */
export function ModelEstimatePanel({ estimate }: { estimate: ModelEstimate | null | undefined }) {
  if (!estimate) {
    return (
      <StateBlock variant="unavailable" title="No model estimate for this project" waitingOn="the trained model">
        No validated model exists yet, so nothing is estimated and no placeholder range is shown.
      </StateBlock>
    );
  }
  return (
    <section className="model-panel" aria-label="Model estimate">
      <Provenance kind="modeled" source={`model ${estimate.model_version}`} />
      <RiskInterval estimate={estimate} />
      <ContributionBars contributions={estimate.contributions} />
    </section>
  );
}
