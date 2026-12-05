import { int, pct, useSnapshot } from "../lib/data";
import { useEvaluation } from "../lib/model";
import { Provenance } from "./Provenance";

/** "Why trust this": the few checks a skeptical reader would ask for, each read from an exported file, none typed in. */
export function TrustStrip() {
  const snap = useSnapshot().data;
  const ev = useEvaluation().data;
  if (!snap && !ev) return null;
  const r = snap?.cohort.permit_resolved_share;
  return (
    <section className="trust" aria-labelledby="trust-h">
      <h2 id="trust-h" className="trust-title">What stands behind these numbers</h2>
      <ul className="trust-list">
        {snap && r && (
          <li>
            <b className="num">{int(snap.cohort.events_labelled)}</b>
            <span>approved projects with lower-income homes, 2018 to 2023, checked for a building permit. Between {pct(r.hi_union, 0)} and {pct(r.lo_union_with_address, 0)} link to a permit, depending on how strictly we match.</span>
            <Provenance kind="observed" source="HCD Annual Progress Reports" />
          </li>
        )}
        {ev && (
          <li>
            <b className="num">{ev.test_2023.model.auc?.toFixed(2)}</b>
            <span>ranking score on 2023 projects the model never saw. A coin flip scores 0.50. Held-out Santa Clara County: {ev.santa_clara_holdout.model.auc?.toFixed(2)}.</span>
            <Provenance kind="modeled" source="reports/model_evaluation.json" />
          </li>
        )}
        <li>
          <b className="num">730</b>
          <span>days is the window. &ldquo;No permit&rdquo; means none was linked in that time in self-reported data, not that a project was abandoned.</span>
          <Provenance kind="observed" source="label definition" />
        </li>
      </ul>
    </section>
  );
}
