import { useId, useState, type ReactNode } from "react";
import { csvDownloadHref } from "../lib/data";
import { CountUp } from "./CountUp";
import { Skyline } from "./Skyline";
import { Provenance, type ProvenanceKind } from "./Provenance";

interface Attributed {
  provenance: ProvenanceKind;
  source: string;
}

export interface StatProps extends Attributed {
  value: string;
  label: string;
  note?: ReactNode;
}

export function Stat({ value, label, note, provenance, source }: StatProps) {
  return (
    <div className="stat">
      <span className="stat-value"><CountUp text={value} /></span>
      <span className="stat-label">{label}</span>
      {note && <span className="stat-note">{note}</span>}
      <Provenance kind={provenance} source={source} />
    </div>
  );
}

export interface ChartFrameProps extends Attributed {
  title: string;
  /** Plain-language reading of the chart, shown above it. */
  summary: ReactNode;
  chart: ReactNode;
  table: ReactNode;
  csv?: { filename: string; header: string[]; rows: (string | number)[][] };
  footnote?: ReactNode;
}

export function ChartFrame({ title, summary, chart, table, csv, footnote, provenance, source }: ChartFrameProps) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const id = useId();
  return (
    <section className="panel" aria-labelledby={`${id}-t`}>
      <div className="panel-title">
        <h3 id={`${id}-t`}>{title}</h3>
        <div className="tools">
          <div className="seg" role="group" aria-label={`${title}: view`}>
            <button type="button" aria-pressed={view === "chart"} onClick={() => setView("chart")}>
              Chart
            </button>
            <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>
              Table
            </button>
          </div>
          {csv && (
            <a className="btn ghost small" href={csvDownloadHref(csv.header, csv.rows)} download={csv.filename}>
              CSV
            </a>
          )}
        </div>
      </div>
      <p>{summary}</p>
      <div className="chart">{view === "chart" ? chart : <div className="table-wrap">{table}</div>}</div>      {footnote && <p className="small muted">{footnote}</p>}
      <Provenance kind={provenance} source={source} />
    </section>
  );
}

export function PageHead({ eyebrow, title, lede }: { eyebrow: string; title: ReactNode; lede?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="page-head-copy">
        <span className="eyebrow">{eyebrow}</span>
        <h1 style={{ fontSize: "var(--step-5)" }}>{title}</h1>
        {lede && <p className="lede">{lede}</p>}
      </div>
      <Skyline compact />
    </header>
  );
}

export function Notice({ children, neutral = false }: { children: ReactNode; neutral?: boolean }) {
  return (
    <p className={neutral ? "notice neutral" : "notice"} role="note">
      {children}
    </p>
  );
}

/** Shown wherever RHNA progress figures appear until Codex task C2 confirms what "units" counts. */
export function UnitsCaveat({ short = false }: { short?: boolean }) {
  return (
    <Notice neutral={short}>
      {short
        ? "Same caveat as above: reported figures, not confirmed completed homes."
        : "HCD has not confirmed exactly what the “units” columns in its RHNA progress file count. Read these as reported figures, not as confirmed completed homes."}
    </Notice>
  );
}
