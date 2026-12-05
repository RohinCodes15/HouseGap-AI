import { useId, useState } from "react";
import { Provenance } from "../../components/Provenance";
import { int } from "../../lib/data";
import { useEvaluation } from "../../lib/model";

const LO = 0.4;
const HI = 1;
const at = (v: number) => `${((v - LO) / (HI - LO)) * 100}%`;

interface Row { id: string; label: string; auc: number; ci?: [number, number]; n: number; kind: "model" | "base"; note: string }

/** AUC of the model and its baselines on the same projects. Whiskers are the bootstrap ranges in model_evaluation.json. */
function AucChart({ rows }: { rows: Row[] }) {
  const [hot, setHot] = useState<string | null>(null);
  const id = useId();
  const row = rows.find((r) => r.id === hot);
  return (
    <div className="auc">
      <div className="auc-rows" role="group" aria-label="Ranking score (AUC) by test" aria-describedby={`${id}-r`}>
        {rows.map((r) => (
          <button key={r.id} type="button" className={`auc-row ${r.kind}`} onPointerEnter={() => setHot(r.id)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(r.id)} onBlur={() => setHot(null)} onClick={() => setHot((h) => (h === r.id ? null : r.id))} aria-pressed={hot === r.id}>
            <span className="auc-label">{r.label}</span>
            <span className="auc-track" aria-hidden="true">
              <span className="auc-chance" style={{ left: at(0.5) }} />
              {r.ci && <span className="auc-ci" style={{ left: at(r.ci[0]), width: `calc(${at(r.ci[1])} - ${at(r.ci[0])})` }} />}
              <span className="auc-dot" style={{ left: at(r.auc) }} />
            </span>
            <span className="auc-val num">{r.auc.toFixed(2)}</span>
          </button>
        ))}
      </div>
      <div className="auc-axis small muted num" aria-hidden="true"><span className="auc-axis-in"><span style={{ left: 0 }}>0.4</span><span style={{ left: at(0.5), transform: "translateX(-50%)" }}>0.5 coin flip</span><span style={{ right: 0 }}>1.0</span></span></div>
      <p id={`${id}-r`} className="readout" aria-live="polite">
        {row ? `${row.label}: AUC ${row.auc.toFixed(4)}${row.ci ? `, 95% range ${row.ci[0].toFixed(2)} to ${row.ci[1].toFixed(2)}` : ""}, ${int(row.n)} projects. ${row.note}` : "Select or hover a row for its exact figure. AUC is a ranking score, not the share of correct predictions."}
      </p>
    </div>
  );
}

interface Bin { mean_predicted: number; observed: number; n: number }

/** Predicted against observed chance of a linked permit, one point per equal-size group of 2023 projects. Below the line = too optimistic. */
function CalibrationPlot({ bins }: { bins: Bin[] }) {
  const [hot, setHot] = useState<number | null>(null);
  const pts = [...bins].reverse().map((b, i) => ({ i, x: (1 - b.mean_predicted) * 100, y: (1 - b.observed) * 100, n: b.n }));
  const p = hot === null ? null : pts[hot];
  const S = 240;
  const px = (v: number) => 24 + (v / 100) * (S - 32);
  const py = (v: number) => S - 24 - (v / 100) * (S - 32);
  return (
    <div className="calp">
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label="Predicted against observed chance of a linked permit for five groups of 2023 projects. All five points fall below the diagonal, so the model was too optimistic.">
        <rect x={px(0)} y={py(100)} width={px(100) - px(0)} height={py(0) - py(100)} className="calp-frame" />
        <path d={`M${px(0)} ${py(0)}L${px(100)} ${py(100)}`} className="calp-diag" />
        {pts.map((q) => (
          <circle key={q.i} cx={px(q.x)} cy={py(q.y)} r={hot === q.i ? 7 : 5} className="calp-pt" tabIndex={0} role="img" aria-label={`Group ${q.i + 1}: predicted ${Math.round(q.x)}%, observed ${Math.round(q.y)}%, ${q.n} projects`}
            onPointerEnter={() => setHot(q.i)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(q.i)} onBlur={() => setHot(null)} />
        ))}
        <text x={px(50)} y={S - 4} textAnchor="middle" className="calp-t">predicted chance linked</text>
        <text x={8} y={py(50)} textAnchor="middle" transform={`rotate(-90 8 ${py(50)})`} className="calp-t">observed</text>
      </svg>
      <p className="readout" aria-live="polite">{p ? `Group ${p.i + 1} of 5 (${int(p.n)} projects): predicted ${Math.round(p.x)}%, observed ${Math.round(p.y)}%.` : "Points below the diagonal mean the model expected more linked permits than there were. The table above lists the same five groups."}</p>
    </div>
  );
}

export function EvalCharts() {
  const ev = useEvaluation().data;
  if (!ev) return null;
  const t = ev.test_2023;
  const sc = ev.santa_clara_holdout;
  const rows: Row[] = [
    { id: "t-m", label: "2023: model", auc: t.model.auc ?? 0, ci: t.model.auc_95ci_bootstrap, n: t.model.n, kind: "model", note: "Fit on earlier years only." },
    { id: "t-u", label: "2023: unit type only", auc: t.unit_category_rate.auc ?? 0, n: t.unit_category_rate.n, kind: "base", note: "Baseline that knows only the unit type." },
    { id: "s-m", label: "Santa Clara: model", auc: sc.model.auc ?? 0, ci: sc.model.auc_95ci_bootstrap, n: sc.model.n, kind: "model", note: "Fit without Santa Clara County." },
    { id: "s-u", label: "Santa Clara: unit type only", auc: sc.unit_category_rate.auc ?? 0, n: sc.unit_category_rate.n, kind: "base", note: "Baseline that knows only the unit type." },
    ...(sc.by_unit_category?.["5+"] ? [{ id: "s-5", label: "Santa Clara: 5+ unit projects", auc: sc.by_unit_category["5+"].auc ?? 0, n: sc.by_unit_category["5+"].n, kind: "model" as const, note: "The harder, more relevant slice." }] : []),
    ...(sc.by_unit_category?.ADU ? [{ id: "s-a", label: "Santa Clara: accessory units", auc: sc.by_unit_category.ADU.auc ?? 0, n: sc.by_unit_category.ADU.n, kind: "model" as const, note: "Close to a coin flip." }] : []),
  ];
  return (
    <section className="panel" aria-labelledby="evc-h">
      <div className="panel-title">
        <h2 id="evc-h" style={{ fontSize: "var(--step-1)", fontFamily: "var(--font-body)" }}>Ranking score against its baselines</h2>
        <Provenance kind="modeled" source="reports/model_evaluation.json" />
      </div>
      <AucChart rows={rows} />
      {ev.calibration_test_2023 && (
        <>
          <h3>Calibration on 2023 projects</h3>
          <CalibrationPlot bins={ev.calibration_test_2023} />
        </>
      )}
    </section>
  );
}
