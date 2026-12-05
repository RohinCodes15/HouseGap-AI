import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Link } from "react-router";
import { linkedChance } from "../../components/ModelPanel";
import { Provenance } from "../../components/Provenance";
import { dateLabel, int, pct } from "../../lib/data";
import { placeName, usePeers } from "../../lib/peers";
import { scoreProject, useModel, type ProjectInput } from "../../lib/model";
import type { Snapshot } from "../../lib/schema";

/** The same default project the Predict page opens with, so the preview matches what the visitor sees one click later. */
const EXAMPLE: ProjectInput = {
  unit_category: "5+", owner: false, li_units: 60, above_mod_units: 0, mod_units: 0, density_bonus: false, li_ndr_units: 0, county: "SANTA CLARA",
};
const TILT = 5;

function PeersRow() {
  const peers = usePeers().data;
  const row = peers?.rhna.cycle6.rows.find((r) => r.jurisdiction === peers.focus);
  if (!peers || !row) return null;
  return (
    <div className="pv-block">
      <p className="pv-label">Neighbors <Provenance kind="observed" source="HCD RHNA progress, cycle 6" /></p>
      <p className="pv-big num">{peers.rhna.cycle6.focus_rank} of {peers.rhna.cycle6.of}</p>
      <p className="pv-note">{placeName(peers.focus)} in Santa Clara County: {int(row.permitted)} of {int(row.target)} lower-income homes reported ({pct(row.share ?? 0, 1)}).</p>
    </div>
  );
}

function ModelRow() {
  const model = useModel().data;
  if (!model) return null;
  const { low, high } = linkedChance(scoreProject(model, EXAMPLE));
  return (
    <div className="pv-block">
      <p className="pv-label">Predict <Provenance kind="hypothetical" source="example project, real model" /></p>
      <p className="pv-big num">{low}% to {high}%</p>
      <p className="pv-note">chance a permit is linked within 730 days for a 60-home, 5+ unit rental project in Santa Clara County.</p>
    </div>
  );
}

/** A live slice of the app: real snapshot, real peers file, real model. Tilts slightly toward the pointer for depth. */
export function Preview({ snapshot }: { snapshot: Snapshot }) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-1, 1], [TILT, -TILT]), { stiffness: 140, damping: 20 });
  const ry = useSpring(useTransform(px, [-1, 1], [-TILT, TILT]), { stiffness: 140, damping: 20 });
  const noLink = Math.round(snapshot.cohort.stalled_share_primary * 100);

  return (
    <motion.div
      className="preview"
      initial={reduce ? false : { opacity: 0, y: 28, rotateX: 8 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.9, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
      style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformPerspective: 1100 }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        px.set(((e.clientX - r.left) / r.width) * 2 - 1);
        py.set(((e.clientY - r.top) / r.height) * 2 - 1);
      }}
      onPointerLeave={() => {
        px.set(0);
        py.set(0);
      }}
    >
      <p className="pv-label">Statewide, approved 2018 to 2023 <Provenance kind="observed" source={`HCD APR, ${dateLabel(snapshot.source.retrieved_utc)}`} /></p>
      <div className="pv-dots" role="img" aria-label={`${noLink} of every 100 entitled projects had no linked building permit within 730 days.`}>
        {Array.from({ length: 100 }, (_, i) => (
          <span key={i} className={i < noLink ? "d n" : "d l"} style={{ ["--i" as string]: i }} />
        ))}
      </div>
      <p className="pv-note"><b className="num">{noLink} of 100</b> entitled projects have no linked building permit within 730 days in the record.</p>
      <div className="pv-split">
        <PeersRow />
        <ModelRow />
      </div>
      <Link className="pv-link" to="/predict">Try your own project</Link>
    </motion.div>
  );
}
