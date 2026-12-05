import { ProvenanceIcon, type ProvenanceKind } from "./Provenance";

const KEY: { kind: ProvenanceKind; title: string; text: string }[] = [
  { kind: "observed", title: "Observed", text: "Taken from a named public record, unchanged or simply added up." },
  { kind: "modeled", title: "Modeled", text: "An estimate from a statistical model, always with a range. Shown on the Predict page." },
  { kind: "hypothetical", title: "Hypothetical", text: "A what-if you set up. Not a forecast, never mixed with observed data." },
];

export function ProvenanceKey() {
  return (
    <aside className="key" aria-label="How to read the labels on this page">
      {KEY.map((k) => (
        <div key={k.kind} className="key-item">
          <span className={`prov-mark prov-${k.kind}`}>
            <ProvenanceIcon kind={k.kind} />
          </span>
          <div>
            <b>{k.title}</b>
            <span>{k.text}</span>
          </div>
        </div>
      ))}
    </aside>
  );
}
