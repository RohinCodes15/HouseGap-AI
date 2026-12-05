import { useState, type ReactNode } from "react";
import { PageHead, Stat } from "../components/Panels";
import { Accuracy } from "./Predict";
import { EvalCharts } from "./methodology/EvalCharts";
import { Modest } from "./methodology/Modest";
import { Pipeline } from "./methodology/Pipeline";
import { SnapshotGate } from "../components/SnapshotGate";
import { StateBlock } from "../components/StateBlock";
import { dateLabel, int, pct } from "../lib/data";
import type { Snapshot } from "../lib/schema";

const TABS = ["Data", "Label and linkage", "Model", "Limitations", "Glossary"] as const;
type Tab = (typeof TABS)[number];
const SRC = "HCD Annual Progress Reports, Table A2";

const FILES = [
  ["apr_table_a2", "APR Table A2 (entitlements, permits)"],
  ["rhna_cycle5", "RHNA progress, 5th cycle"],
  ["rhna_cycle6", "RHNA progress, 6th cycle"],
] as const;

const GLOSSARY: [string, string][] = [
  ["RHNA", "Regional Housing Needs Allocation: the number of homes each city must plan for in an eight-year cycle, split by income level."],
  ["APR", "Annual Progress Report: what each city reports to the state about housing approvals, permits and completions."],
  ["Entitlement", "A city's approval of a project. It is not a building permit, and construction cannot start without the permit."],
  ["Building permit", "The city's permission to begin construction. The next step after entitlement."],
  ["Deed-restricted", "Homes legally reserved for households under an income limit, usually for decades."],
  ["Observed, Modeled, Hypothetical", "Observed: taken from a named public record. Modeled: an estimate from a statistical model, with a range. Hypothetical: a what-if you set up, not a forecast."],
];

function DataTab({ s }: { s: Snapshot }) {
  return (
    <div className="grid">
      <p>Everything shown comes from three public files, downloaded {dateLabel(s.source.retrieved_utc)}. The fingerprint (SHA-256) identifies the exact file used.</p>
      <div className="panel table-wrap">
        <table>
          <thead><tr><th scope="col">File</th><th scope="col">Licence</th><th scope="col">Last updated at source</th><th scope="col">SHA-256</th></tr></thead>
          <tbody>
            {FILES.map(([k, label]) => {
              const f = s.source.files[k];
              return (
                <tr key={k}>
                  <th scope="row">{label}</th><td>{f.license}</td><td>{dateLabel(f.resource_last_modified)}</td><td className="sha">{f.sha256}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="small muted">Metrics snapshot fingerprint: <span className="sha">{s.source.metrics_sha256}</span></p>
    </div>
  );
}

function LabelTab({ s }: { s: Snapshot }) {
  const r = s.cohort.permit_resolved_share;
  return (
    <div className="grid">
      <p>
        The unit of analysis is one approval of a project that includes deed-restricted lower-income homes, entitled from 2018 to
        2023. The outcome is whether a building permit can be linked to that project within 730 days. Approvals whose window had
        not closed are left out rather than counted as failures.
      </p>
      <div className="stat-row">
        <Stat value={int(s.cohort.events_total)} label="entitlement events found" provenance="observed" source={SRC} />
        <Stat value={int(s.cohort.events_labelled)} label="in the main analysis group" provenance="observed" source={SRC} />
        <Stat value={pct(s.cohort.stalled_share_primary)} label="of those have no linked permit in 730 days" provenance="observed" source={SRC} />
        <Stat value={`${s.cohort.median_days_to_permit_resolved} days`} label="median time to permit where one is linked" provenance="observed" source={SRC} />
      </div>
      <p>
        Permits are matched by tracking number or parcel number, because tracking numbers change between reporting years. Street
        address matching is lower confidence and used only as a check: permit-linked share is {pct(r.hi_union)} without it and{" "}
        {pct(r.lo_union_with_address)} with it.
      </p>
      <StateBlock variant="unavailable" level={2} title="Audit results" waitingOn="the linkage audit export">
        An independent check of sampled links was done in Phase 1, and its figures will be shown here once exported.
      </StateBlock>
    </div>
  );
}

function ModelTab({ s }: { s: Snapshot }) {
  return (
    <div className="grid">
      <p>
        The model is trained on 2018 to 2021 entitlements, tuned on 2022 and tested on 2023 ({int(s.cohort.test_year_projects)} projects), with
        Santa Clara County held out ({int(s.cohort.holdout_county_projects)} projects) to test transfer to a new region. Cupertino
        has too few records to test on. It is a logistic regression that runs in your browser; try it on the Predict page.
      </p>
      <Accuracy />
      <EvalCharts />
      <Modest />
      <p className="small muted">Splits are not yet grouped by project or subdivision, so these figures may be somewhat optimistic.</p>
    </div>
  );
}

function LimitsTab() {
  const items = [
    "The data is self-reported by cities and not audited by the state.",
    "A permit that was never reported, or could not be matched to its project, looks the same as no permit.",
    "Linking permits to approvals is imperfect, so the outcome is labelled \"no linked permit\", not \"stalled\".",
    "Later approvals show a higher no-permit share partly because their windows have only just closed.",
    "Only deed-restricted lower-income homes are counted. Accessory units with assumed affordability are excluded.",
    "Cupertino has three labelled records. Statewide patterns are context, not a Cupertino forecast.",
    "What the RHNA file's \"units\" columns count is not yet confirmed.",
  ];
  return <ul className="grid" style={{ gap: "var(--space-3)", paddingLeft: "1.2em", maxWidth: "var(--measure)" }}>{items.map((i) => <li key={i}>{i}</li>)}</ul>;
}

function GlossaryTab() {
  return (
    <dl className="grid" style={{ gap: "var(--space-4)", maxWidth: "var(--measure)", margin: 0 }}>
      {GLOSSARY.map(([t, d]) => (
        <div key={t}><dt style={{ fontWeight: 600 }}>{t}</dt><dd style={{ margin: 0 }} className="muted">{d}</dd></div>
      ))}
    </dl>
  );
}

export default function Methodology() {
  const [tab, setTab] = useState<Tab>("Data");
  const body = (s: Snapshot): ReactNode =>
    ({ Data: <DataTab s={s} />, "Label and linkage": <LabelTab s={s} />, Model: <ModelTab s={s} />, Limitations: <LimitsTab />, Glossary: <GlossaryTab /> })[tab];
  return (
    <div className="page">
      <PageHead
        eyebrow="Methodology"
        title="What this is built on, and what it cannot say"
        lede="Where the numbers come from, how we define the outcome, and where they stop being reliable."
      />
      <SnapshotGate>{(s) => <Pipeline events={s.cohort.events_total} labelled={s.cohort.events_labelled} cupertino={s.cohort.cupertino.length} />}</SnapshotGate>
      <div className="seg" role="group" aria-label="Methodology sections" style={{ flexWrap: "wrap", marginBottom: "var(--space-6)" }}>
        {TABS.map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <SnapshotGate>{(s) => body(s)}</SnapshotGate>
    </div>
  );
}
