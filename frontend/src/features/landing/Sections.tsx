import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router";
import { Provenance } from "../../components/Provenance";
import { int, pct } from "../../lib/data";
import { calibrationSummary, useEvaluation, useModel } from "../../lib/model";
import type { Snapshot } from "../../lib/schema";
import { Magnet } from "./Magnet";

const ENTER = { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const };

/** One stagger per bento, played once as it scrolls in. Not applied to ordinary sections. */
function Tile({ i, className, as = "div", children }: { i: number; className: string; as?: "div" | "li"; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={`tile ${className}`}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ ...ENTER, delay: i * 0.07 }}
    >
      {children}
    </Tag>
  );
}

export function HowItWorks() {
  const features = useModel().data?.features.length;
  const steps = [
    { t: "A label from the record", d: "An approved project counts as no linked permit when none appears in the city's own reports within 730 days. A permit that was never reported looks the same." },
    { t: "Only what was known at approval", d: `${features ?? "13"} inputs from the approval-year record: unit type, tenure, home counts by income, density bonus and the county's permit history. Nothing from later years.` },
    { t: "A range, with reasons", d: "A logistic regression scores the project. One hundred refits on resampled data give the range, and each factor shows whether it pushed the estimate up or down." },
  ];
  return (
    <section className="story" aria-labelledby="how-h">
      <h2 id="how-h">How the estimate is made</h2>
      <ol className="steps">
        {steps.map((s, i) => (
          <Tile key={s.t} i={i} className="step" as="li">
            <span className="step-no" aria-hidden="true">{i + 1}</span>
            <h3>{s.t}</h3>
            <p className="muted">{s.d}</p>
          </Tile>
        ))}
      </ol>
    </section>
  );
}

export function Evidence({ snapshot }: { snapshot: Snapshot }) {
  const ev = useEvaluation().data;
  if (!ev) return null;
  const t = ev.test_2023.model;
  const sc = ev.santa_clara_holdout;
  const cal = ev.calibration_test_2023 ? calibrationSummary(ev.calibration_test_2023, t.stalled_share) : null;
  return (
    <section className="story" aria-labelledby="ev-h">
      <h2 id="ev-h">What the evidence supports</h2>
      <p className="lede">Tested on a year and a county the model never saw. These are ranking scores, not accuracy percentages.</p>
      <div className="bento">
        <Tile i={0} className="b-lg">
          <Provenance kind="modeled" source="2023 test year" />
          <p className="big num">{t.auc?.toFixed(2)}</p>
          <h3>2023 projects</h3>
          <p className="muted">{int(t.n)} projects, 95% range {t.auc_95ci_bootstrap[0].toFixed(2)} to {t.auc_95ci_bootstrap[1].toFixed(2)}. A coin flip is 0.50.</p>
        </Tile>
        <Tile i={1} className="b-md">
          <Provenance kind="modeled" source="reports/model_evaluation.json" />
          <p className="big num">{sc.model.auc?.toFixed(2)}</p>
          <h3>Santa Clara County, held out</h3>
          <p className="muted">Fit without it, scored on {int(sc.model.n)} of its projects. A unit-type-only guess scores {sc.unit_category_rate.auc?.toFixed(2)}. Most of the gap is telling accessory units from large buildings.</p>
        </Tile>
        {cal && (
          <Tile i={2} className="b-half">
            <Provenance kind="modeled" source="2023 calibration" />
            <p className="big num">{pct(cal.predictedLinked, 0)} vs {pct(cal.observedLinked, 0)}</p>
            <h3>Too optimistic in 2023</h3>
            <p className="muted">Expected chance of a linked permit against the share that had one. Read ranges as optimistic.</p>
          </Tile>
        )}
        <Tile i={3} className="b-half">
          <Provenance kind="observed" source="HCD Annual Progress Reports" />
          <h3>{int(snapshot.cohort.events_labelled)} labelled projects. 3 in Cupertino.</h3>
          <p className="muted">That is why the model is statewide and no accuracy is claimed for Cupertino. Splits are not yet grouped by project, so every figure here may be somewhat optimistic.</p>
          <Link className="textlink" to="/methodology">Read the method and its limits</Link>
        </Tile>
      </div>
    </section>
  );
}

const CARDS = [
  { to: "/map", kind: "observed", title: "See the map", text: "Every home Cupertino reported to the state, in 3D, with what happened to each project.", status: "HCD Annual Progress Reports" },
  { to: "/predict", kind: "modeled", title: "Check one project", text: "Estimate the chance a project gets a building permit, with the reasons and the uncertainty.", status: "statewide model, in your browser" },
  { to: "/dashboard", kind: "observed", title: "See the numbers", text: "Cupertino's progress against its housing goal, and how it compares with its neighbors.", status: "HCD RHNA and APR files" },
  { to: "/methodology", kind: "observed", title: "How we know", text: "Where the data comes from, how the model was tested, and what it cannot tell you.", status: "reports and audits in this repo" },
] as const;

/** Cursor-following light on each card; the position is written to CSS variables so nothing re-renders. */
export function Showcase() {
  return (
    <section className="story" aria-labelledby="show-h">
      <h2 id="show-h">Where to start</h2>
      <div className="grid two">
        {CARDS.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="panel spot"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty("--px", `${e.clientX - r.left}px`);
              e.currentTarget.style.setProperty("--py", `${e.clientY - r.top}px`);
            }}
          >
            <Provenance kind={c.kind} source={c.status} />
            <h3>{c.title}</h3>
            <p className="muted">{c.text}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="final" aria-labelledby="final-h">
      <h2 id="final-h">Start with Cupertino</h2>
      <p className="lede">See where approvals have turned into permits, and where the record goes quiet.</p>
      <div className="hero-actions">
        <Magnet>
          <Link className="btn" to="/dashboard">Explore the dashboard</Link>
        </Magnet>
        <Link className="btn ghost" to="/predict">Try a project</Link>
      </div>
    </section>
  );
}
