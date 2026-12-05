import { motion, useMotionValue, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useRef } from "react";
import { Provenance } from "../../components/Provenance";
import { int } from "../../lib/data";
import { useEvaluation, useModel } from "../../lib/model";

/** Numbers that are not in the app's data files come from HANDOFF.md (Phase 1 audit) and are named as such in the source label. */
const TABLE_A2_ROWS = 928175;
const LINK_AUDIT = { correct: 55, of: 60 };

interface Stage { title: string; text: string; source: string; kind: "observed" | "modeled" }

/**
 * Seven verified stages, top to bottom. The ordered list is the real content and is always rendered; the line that draws
 * itself as you scroll and the staggered entrances are decoration and switch off under reduced motion.
 */
export function Pipeline({ events, labelled, cupertino }: { events: number; labelled: number; cupertino: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLOListElement>(null);
  const model = useModel().data;
  const ev = useEvaluation().data;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  const spring = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  const full = useMotionValue(1);
  const draw = reduce ? full : spring;

  const stages: Stage[] = [
    { title: "California housing data", text: `${int(TABLE_A2_ROWS)} rows of the state's Annual Progress Report Table A2 (2018 to 2025) and the RHNA progress files, reported by cities themselves.`, source: "HANDOFF.md, data/raw/MANIFEST.json", kind: "observed" },
    { title: "Linking permits to approvals", text: `${int(events)} approval events, each matched to a later building permit by parcel number and tracking ID. ${LINK_AUDIT.correct} of ${LINK_AUDIT.of} audited matches were strictly correct.`, source: "HANDOFF.md, two independent audits", kind: "observed" },
    { title: "Only what was known at approval", text: `${model ? model.features.length : 13} inputs from the approval-year record. Anything that appears after approval is excluded so it cannot leak the answer.`, source: "ml/train.py, AGENTS.md leakage rules", kind: "modeled" },
    { title: "Logistic regression", text: `One simple model fitted on ${model ? int(model.training_n) : "2,944"} labelled projects, then ${model ? model.bootstrap_raw.length : 100} refits on resampled data to give a range.`, source: "ml/train.py, api/exports/model.json", kind: "modeled" },
    { title: "Tested on a year and a county it never saw", text: ev ? `2023: ${int(ev.test_2023.model.n)} projects. Santa Clara County, fit without it: ${int(ev.santa_clara_holdout.model.n)} projects. Splits are not yet grouped by project.` : "A 2023 test year and a held-out county.", source: "reports/model_evaluation.json", kind: "modeled" },
    { title: "Explained, with a range", text: "Each estimate lists the factors pushing it up or down and shows an uncertainty range, rounded to 5 points.", source: "Predict page", kind: "modeled" },
    { title: "For planning, not decisions", text: `${labelled.toLocaleString("en-US")} labelled projects, ${cupertino} in Cupertino, so no Cupertino accuracy is claimed. The label includes permits never reported or matched.`, source: "Methodology, Limitations", kind: "observed" },
  ];

  return (
    <section aria-labelledby="pipe-h" className="pipe-wrap">
      <h2 id="pipe-h">From public records to an estimate</h2>
      <ol className="pipe" ref={ref}>
        <svg className="pipe-line" viewBox="0 0 4 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M2 0V100" className="pipe-rail" vectorEffect="non-scaling-stroke" />
          <motion.path d="M2 0V100" className="pipe-draw" vectorEffect="non-scaling-stroke" style={{ pathLength: draw }} />
        </svg>
        {stages.map((s, i) => (
          <motion.li
            key={s.title}
            className="pipe-stage"
            initial={reduce ? false : { opacity: 0, x: -14 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.55, delay: 0.04 * (i % 3), ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="pipe-dot" aria-hidden="true">{i + 1}</span>
            <div className="pipe-body">
              <h3>{s.title}</h3>
              <p className="muted">{s.text}</p>
              <Provenance kind={s.kind} source={s.source} />
            </div>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
