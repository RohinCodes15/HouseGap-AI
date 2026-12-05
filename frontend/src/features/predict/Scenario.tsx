import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { Provenance } from "../../components/Provenance";
import { int } from "../../lib/data";
import { calibrationSummary, useEvaluation } from "../../lib/model";
import { runScenario } from "../../lib/scenario";

const SPRING = { stiffness: 170, damping: 26, mass: 0.7 };

/** Display-only number that eases to its target. Screen readers get the exact final value from a separate hidden node. */
function Flow({ value, format }: { value: number; format: (v: number) => string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const mv = useMotionValue(value);
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      if (ref.current) ref.current.textContent = format(value);
      return;
    }
    const controls = animate(mv, value, { type: "spring", ...SPRING });
    return () => controls.stop();
  }, [value, reduce, mv, format]);
  useEffect(() => mv.on("change", (v) => { if (ref.current) ref.current.textContent = format(v); }), [mv, format]);
  return (
    <>
      <span ref={ref} aria-hidden="true">{format(value)}</span>
      <span className="visually-hidden">{format(value)}</span>
    </>
  );
}

const signed = (v: number, unit: string) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(Math.round(v))}${unit}`;
const homesFmt = (v: number) => String(Math.round(v));
const pctFmt = (v: number) => `${Math.round(v)}%`;

interface Props {
  homes: number;
  baselinePct: number;
  lowPct: number;
  highPct: number;
}

/**
 * Signature view: one strip, the project's lower-income homes left to right. The hatched band is the model's own range
 * (baseline), the dashed tick is the baseline, and the solid fill springs to the chance you chose.
 */
function CapacityStrip({ homes, baselinePct, lowPct, highPct, hypPct }: Props & { hypPct: number }) {
  const reduce = useReducedMotion();
  const fill = useSpring(hypPct, reduce ? { duration: 0 } : SPRING);
  useEffect(() => { fill.set(hypPct); }, [hypPct, fill]);
  const width = useTransform(fill, (v) => `${v}%`);
  const label = `Strip of ${int(homes)} lower-income homes. Model range ${lowPct}% to ${highPct}%, baseline ${baselinePct}%, hypothetical ${hypPct}%.`;
  return (
    <div className="strip" role="img" aria-label={label}>
      <div className="strip-track">
        <span className="strip-range" style={{ left: `${lowPct}%`, width: `${Math.max(highPct - lowPct, 1)}%` }} />
        <motion.span className="strip-fill" style={{ width }} />
        <span className="strip-base" style={{ left: `${baselinePct}%` }} />
      </div>
      <div className="strip-scale num small muted" aria-hidden="true">
        <span>0 homes</span>
        <span>{int(homes)} homes</span>
      </div>
    </div>
  );
}

export function Scenario({ homes, baselinePct, lowPct, highPct }: Props) {
  const id = useId();
  const [chosen, setChosen] = useState<number | null>(null);
  const hypPct = chosen ?? baselinePct;
  const r = runScenario({ homes, baselinePct, hypotheticalPct: hypPct });
  const ev = useEvaluation().data;
  const cal = ev?.calibration_test_2023 ? calibrationSummary(ev.calibration_test_2023, ev.test_2023.model.stalled_share) : null;
  const changed = chosen !== null && chosen !== baselinePct;
  const dir = r.deltaHomes > 0 ? "more" : "fewer";

  return (
    <section className="panel scenario" aria-labelledby={`${id}-h`}>
      <div className="panel-title">
        <h2 id={`${id}-h`} style={{ fontSize: "var(--step-1)", fontFamily: "var(--font-body)" }}>What if the chance were different?</h2>
        <Provenance kind="hypothetical" source="a number you choose, not a forecast" />
      </div>
      <p className="muted">Move the slider to test a different chance that a permit is linked, and see what it would mean for this project&rsquo;s homes. It does not change the model.</p>

      <div className="scn-controls">
        <label htmlFor={`${id}-s`} className="scn-label">Chance a permit is linked within 730 days</label>
        <input id={`${id}-s`} className="scn-slider" type="range" min={0} max={100} step={1} value={hypPct}
          aria-valuetext={`${hypPct} percent`} onChange={(e) => setChosen(Number(e.target.value))} style={{ ["--pct" as string]: `${hypPct}%` }} />
        <button type="button" className="btn ghost small" onClick={() => setChosen(null)} disabled={!changed}>Reset to the model estimate</button>
      </div>

      <div className="scn-numbers">
        <div>
          <p className="small muted">Model estimate</p>
          <p className="scn-big num">{baselinePct}%</p>
          <p className="small muted num">range {lowPct}% to {highPct}%</p>
        </div>
        <div>
          <p className="small muted">Your hypothetical</p>
          <p className="scn-big num"><Flow value={hypPct} format={pctFmt} /></p>
          <p className="small muted num"><Flow value={r.deltaPoints} format={(v) => `${signed(v, " points")}`} /> from the estimate</p>
        </div>
        <div>
          <p className="small muted">Homes expected to get a linked permit</p>
          <p className="scn-big num"><Flow value={r.hypotheticalHomes} format={homesFmt} /> <span className="scn-of">of {int(homes)}</span></p>
          <p className="small muted num"><Flow value={r.deltaHomes} format={(v) => signed(v, " homes")} /> against {homesFmt(r.baselineHomes)} at the estimate</p>
        </div>
      </div>

      <CapacityStrip homes={homes} baselinePct={baselinePct} lowPct={lowPct} highPct={highPct} hypPct={hypPct} />

      <p className="scn-read" role="status">
        {changed && r.deltaHomes !== 0
          ? `At ${hypPct}% instead of ${baselinePct}%, about ${int(Math.abs(Math.round(r.deltaHomes)))} ${dir} of these ${int(homes)} homes would be expected to have a linked permit. This is arithmetic on a number you chose, not a prediction of what any policy would do.`
          : "The slider is at the model estimate, so nothing differs yet."}
        {changed && (hypPct < lowPct || hypPct > highPct) ? " Your number is outside the model's own range." : ""}
      </p>

      <details className="scn-assume" open>
        <summary>Assumptions that always apply</summary>
        <ul className="fine">
          <li>The estimate is the model&rsquo;s, from statewide self-reported records, rounded to the nearest 5 points. The hypothetical is only the number you set. Neither is a proven effect of any policy.</li>
          <li>Expected homes = homes in the project × chance. A real project gets a permit for all of its homes or none, so this is an average over many similar projects.</li>
          <li>A linked permit is not a completed home. Homes can still be delayed or never built.</li>
          <li>The label is &ldquo;no permit linked in self-reported data&rdquo;, which includes permits never reported or matched, so the true chance is uncertain in both directions.</li>
          {cal && <li>Weak calibration: on 2023 projects the model expected a {Math.round(cal.predictedLinked * 100)}% chance of a linked permit and {Math.round(cal.observedLinked * 100)}% had one. Treat the estimate as optimistic.</li>}
        </ul>
      </details>
    </section>
  );
}
