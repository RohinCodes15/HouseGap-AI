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

export function Provenance({ kind, source }: ProvenanceProps) {
  return (
    <span className={`prov prov-${kind}`}>
      <ProvenanceIcon kind={kind} />
      <span>
        <b>{LABEL[kind]}</b> <span className="prov-source">· {source}</span>
      </span>
    </span>
  );
}
