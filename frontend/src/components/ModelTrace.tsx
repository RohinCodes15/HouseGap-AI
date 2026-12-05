import { useEffect, useState } from "react";
import { int, pct } from "../lib/format";
import { FACTOR_LABEL, featureVector, type Model } from "../lib/model";
import { inputFor, type Place } from "../lib/places";

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Replays the model's own arithmetic for one project: start from the average, add each factor, end at the estimate. */
function steps(model: Model, place: Place) {
  const x = featureVector(model, inputFor(place));
  const all = model.features.map((f, i) => ({ f, label: FACTOR_LABEL[f] ?? f, effect: ((x[i]! - model.standardize.mean[i]!) / model.standardize.scale[i]!) * model.coef[i]! }));
  const effects = all.filter((e) => Math.abs(e.effect) >= 0.04).sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  const tiny = all.filter((e) => Math.abs(e.effect) < 0.04).reduce((n, e) => n + e.effect, 0);
  let z = model.intercept + tiny;
  const start = sigmoid(z);
  const rows = effects.map((e) => {
    const before = sigmoid(z);
    z += e.effect;
    return { ...e, before, after: sigmoid(z) };
  });
  return { start, rows, end: sigmoid(z) };
}

export function ModelTrace({ model, place }: { model: Model; place: Place }) {
  const { start, rows, end } = steps(model, place);
  const total = rows.length + 2;
  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [shown, setShown] = useState(reduce ? total : 1);

  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setShown((n) => (n >= total ? n : n + 1)), 450);
    return () => clearInterval(t);
  }, [total, reduce]);

  const color = end >= 0.75 ? "var(--high)" : end >= 0.55 ? "var(--medium)" : "var(--low)";
  return (
    <section className="trace" aria-label={`How the model scores ${place.label}`}>
      <div className="trace-head">
        <h2>Our AI model at work: {place.label}</h2>
        <p className="muted small">
          {int(place.homes)} homes{place.affordable ? `, ${int(place.affordable)} affordable` : ""}, {place.tenure === "Owner" ? "for sale" : "rental"}
          {place.density_bonus ? ", density bonus" : ""}. Click any block on the map to trace a different one.
        </p>
      </div>
      <ol className="trace-steps">
        <li className="on">
          <span className="t-n">1</span>
          <span>Start from a typical project (small factors included): <b>{pct(start)}</b> risk. The model learned this from {int(model.training_n)} past approved projects, {pct(model.global_stalled_rate)} of which had no permit within two years.</span>
        </li>
        {rows.map((r, i) => (
          <li key={r.f} className={shown > i + 1 ? "on" : ""}>
            <span className="t-n">{i + 2}</span>
            <span>
              {r.label}: <b className={r.effect > 0 ? "t-up" : "t-down"}>{r.effect > 0 ? "raises" : "lowers"} risk</b>{" "}
              <span className="t-move">{pct(r.before)} → {pct(r.after)}</span>
            </span>
          </li>
        ))}
        <li className={`final ${shown >= total ? "on" : ""}`}>
          <span className="t-n" style={{ background: color }}>✓</span>
          <span>
            Result: <b style={{ color }}>{pct(end)} chance of no building permit within two years</b>
            {place.status !== "approved" && (
              <> &middot; What really happened: {place.status === "built" ? "built" : "permit issued"}{place.affordable === 0 ? " (no affordable homes, so this is only a rough check)" : ""}</>
            )}
          </span>
        </li>
      </ol>
    </section>
  );
}
