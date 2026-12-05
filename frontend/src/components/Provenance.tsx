import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";

export type ProvenanceKind = "observed" | "modeled" | "hypothetical";

const LABEL: Record<ProvenanceKind, string> = {
  observed: "Observed",
  modeled: "Modeled",
  hypothetical: "Hypothetical",
};

// Shape, not colour, tells the states apart: filled disc, half-filled disc, dashed ring.
export function ProvenanceIcon({ kind }: { kind: ProvenanceKind }) {
  return (
    <svg viewBox="0 0 14 14" aria-hidden="true" focusable="false">
      {kind === "observed" && <circle cx="7" cy="7" r="6" fill="currentColor" />}
      {kind === "modeled" && (
        <>
          <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 1.5a5.5 5.5 0 0 0 0 11z" fill="currentColor" />
        </>
      )}
      {kind === "hypothetical" && (
        <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.4 2" />
      )}
    </svg>
  );
}

export interface ProvenanceProps {
  kind: ProvenanceKind;
  /** Named dataset or model the figure comes from. Required so no figure is unattributed. */
  source: string;
}

const MEANING: Record<ProvenanceKind, string> = {
  observed: "Taken from the named public record, unchanged or simply added up.",
  modeled: "An estimate from a statistical model, shown with a range. It is an association in past reports, not a forecast.",
  hypothetical: "A what-if you set up. Not a forecast, and never mixed with observed data.",
};

/** The pill is a disclosure: it expands in place (no floating layer to clip) to say what the label means and where it comes from. */
export function Provenance({ kind, source }: ProvenanceProps) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const id = useId();
  return (
    <span className="prov-wrap">
      <button type="button" className={`prov prov-${kind}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <ProvenanceIcon kind={kind} />
        <span>
          <b>{LABEL[kind]}</b> <span className="prov-source">· {source}</span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.span
            id={id}
            className="prov-note"
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <span><b>{LABEL[kind]}.</b> {MEANING[kind]} Source: {source}.</span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
