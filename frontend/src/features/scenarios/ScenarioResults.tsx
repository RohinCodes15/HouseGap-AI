import { UnitsCaveat } from "../../components/Panels";
import { Provenance } from "../../components/Provenance";
import { int } from "../../lib/data";
import { shortfall, type Outcome } from "../../lib/scenario";

interface ResultsProps {
  target: number;
  reported: number;
  remaining: number;
  rowCount: number;
  starting: Outcome;
  yours: Outcome;
  changed: boolean;
  announce: string;
}

function CapacityBar({ label, tone, o, scale, remaining }: { label: string; tone: "start" | "yours"; o: Outcome; scale: number; remaining: number }) {
  return (
    <div className={`cap cap-${tone}`}>
      <div className="cap-head">
        <span>{label}</span>
        <b className="num">{int(Math.round(o.expected))} homes</b>
      </div>
      <div className="cap-track" role="img" aria-label={`${label}: about ${int(Math.round(o.expected))} homes with a building permit, spread ${int(o.low)} to ${int(o.high)}, against ${int(remaining)} remaining`}>
        <span className="cap-band" style={{ left: `${(o.low / scale) * 100}%`, width: `${Math.max(((o.high - o.low) / scale) * 100, 0.6)}%` }} />
        <span className="cap-fill" style={{ ["--w" as string]: Math.min(o.expected / scale, 1) }} />
        <span className="cap-goal" style={{ left: `${(remaining / scale) * 100}%` }}><em>{int(remaining)} remaining</em></span>
      </div>
      <p className="small muted cap-note">
        10th to 90th percentile if projects are independent: {int(o.low)} to {int(o.high)}. Outcomes are lumpy: one large project dominates.
      </p>
    </div>
  );
}

export function ScenarioResults({ target, reported, remaining, rowCount, starting, yours, changed, announce }: ResultsProps) {
  const scale = Math.max(remaining, starting.high, yours.high, 1);
  const diff = Math.round(yours.expected) - Math.round(starting.expected);
  return (
    <div className="results-stack">
      <section className="panel" aria-labelledby="obs-h">
        <h2 id="obs-h" className="card-title">Observed target</h2>
        <dl className="facts facts-row">
          <div><dt>Cupertino 6th-cycle lower-income target</dt><dd className="num">{int(target)}</dd></div>
          <div><dt>Reported so far</dt><dd className="num">{int(reported)}</dd></div>
          <div><dt>Remaining (provisional)</dt><dd className="num"><b>{int(remaining)}</b></dd></div>
        </dl>
        <UnitsCaveat />
        <Provenance kind="observed" source="HCD RHNA progress file" />
      </section>

      <section className="panel hypo-panel" aria-labelledby="hyp-h">
        <h2 id="hyp-h" className="card-title">If your assumptions held</h2>
        <Provenance kind="hypothetical" source="your assumptions, statewide historical rates" />
        {rowCount === 0 ? (
          <p className="muted">Add a hypothetical project to see how many lower-income homes could get a building permit within 730 days of approval.</p>
        ) : (
          <>
            <p className="small">Expected lower-income homes with a building permit within 730 days of approval. A permit is not a completed home.</p>
            <CapacityBar label="Starting chances (statewide history)" tone="start" o={starting} scale={scale} remaining={remaining} />
            {changed ? (
              <CapacityBar label="Your chances" tone="yours" o={yours} scale={scale} remaining={remaining} />
            ) : (
              <p className="small muted">Change a chance on any project to compare it with the starting chances.</p>
            )}
            <div className="cap-legend small muted" aria-hidden="true">
              <span><i className="lg-fill" /> expected</span>
              <span><i className="lg-band" /> spread</span>
              <span><i className="lg-goal" /> remaining target</span>
            </div>
            <dl className="facts">
              {changed && (
                <div>
                  <dt>Difference, your chances minus starting (a change in your assumption, not an effect of any action)</dt>
                  <dd className="num">{diff >= 0 ? "+" : "−"}{int(Math.abs(diff))} homes</dd>
                </div>
              )}
              <div>
                <dt>Gap left in building permits if {changed ? "your chances" : "the starting chances"} held (hypothetical)</dt>
                <dd className="num">
                  {int(shortfall(remaining, Math.round((changed ? yours : starting).expected)))} of {int(remaining)}
                </dd>
              </div>
            </dl>
          </>
        )}
        <ul className="small muted fine">
          <li>Your chances are assumptions, not predictions. Changing one does not show that any action can achieve it.</li>
          <li>Starting chances are statewide history for each project type, not Cupertino rates and not a model estimate.</li>
          <li>The spread assumes projects succeed independently. Real projects are linked, so reality can vary more.</li>
          <li>The target runs to 2031. This view covers only permits within 730 days of approval.</li>
        </ul>
      </section>
      <p className="visually-hidden" role="status" aria-live="polite">{announce}</p>
    </div>
  );
}
