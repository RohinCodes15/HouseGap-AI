import { lazy, Suspense, useMemo } from "react";
import { useSearchParams } from "react-router";
import { MarkLegend } from "../components/marks";
import { Notice, PageHead } from "../components/Panels";
import { SnapshotGate } from "../components/SnapshotGate";
import { StateBlock } from "../components/StateBlock";
import { filterRows, rowsFromCaseStudy, rowsFromExport, type ExplorerRow } from "../lib/explorer";
import { chips, parseFilters, toParams, type Filters } from "../lib/filters";
import { useProjects } from "../lib/projects";
import type { Snapshot } from "../lib/schema";
import { FilterPanel } from "./projects/FilterPanel";
import { ProjectCards, ProjectTable } from "./projects/ProjectList";
import { ProjectPanel } from "./projects/ProjectPanel";

// MapLibre is large; it loads only when a map can actually be drawn.
const ProjectMap = lazy(() => import("../components/ProjectMap"));

type View = "list" | "table" | "map";
const VIEWS: View[] = ["list", "table", "map"];

const byNewest = (a: ExplorerRow, b: ExplorerRow) => b.entitled.localeCompare(a.entitled);

function Explorer({ s }: { s: Snapshot }) {
  const [params, setParams] = useSearchParams();
  const projects = useProjects();

  const exported = projects.data?.status === "ready" ? projects.data.data : null;
  const allRows = useMemo(() => (exported ? rowsFromExport(exported.records) : rowsFromCaseStudy(s)), [exported, s]);
  const options = useMemo(
    () => ({ years: s.cohort.by_entitlement_year.map((y) => y.ent_year), categories: s.cohort.by_unit_cat.map((c) => c.UNIT_CAT) }),
    [s],
  );
  const filters = parseFilters(params, options);
  const active = chips(filters);
  const rows = filterRows(allRows, filters).sort(byNewest);

  const hasCoords = allRows.some((r) => r.location);
  const rawView = params.get("view");
  const requested = VIEWS.find((v) => v === rawView) ?? "list";
  const view: View = requested === "map" && !hasCoords ? "list" : requested;
  const selectedKey = params.get("sel");
  const selected = allRows.find((r) => r.key === selectedKey) ?? null;

  const writeParams = (next: URLSearchParams, push = false) => setParams(next, { replace: !push });
  const commitFilters = (next: Filters) => {
    const p = toParams(next);
    if (params.get("view")) p.set("view", params.get("view")!);
    if (selectedKey) p.set("sel", selectedKey);
    writeParams(p);
  };
  const setView = (v: View) => {
    const p = new URLSearchParams(params);
    p.set("view", v);
    writeParams(p);
  };
  const select = (key: string) => {
    const p = new URLSearchParams(params);
    p.set("sel", key);
    writeParams(p, true);
  };
  const close = () => {
    const key = selectedKey;
    const p = new URLSearchParams(params);
    p.delete("sel");
    writeParams(p);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-row="${CSS.escape(key ?? "")}"]`)?.focus());
  };

  const showList = view !== "map";
  return (
    <div className="explorer">
      <FilterPanel filters={filters} options={options} activeCount={active.length} onChange={commitFilters} />

      <section className="results" aria-labelledby="res-h">
        <div className="panel-title">
          <h2 id="res-h" className="card-title">
            Projects <span className="muted num">({rows.length})</span>
          </h2>
          <div className="seg" role="group" aria-label="Results view">
            <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>Cards</button>
            <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>Table</button>
            <button type="button" aria-pressed={view === "map"} disabled={!hasCoords} aria-describedby={hasCoords ? undefined : "map-why"} onClick={() => setView("map")}>
              Map
            </button>
          </div>
        </div>
        {!hasCoords && (
          <p id="map-why" className="small muted">
            Map appears once an export with approximate project areas passes validation. No location is drawn without one.
          </p>
        )}

        {exported ? (
          <Notice neutral>Statewide project records, as of {exported.as_of}. Observed from public reports; locations are approximate areas.</Notice>
        ) : (
          <Notice>
            Historical case study: Cupertino&rsquo;s three labelled events. They illustrate what a record looks like. They are not a validated local
            test set, and no accuracy claim is made for Cupertino. Statewide records are not yet available.
          </Notice>
        )}
        {projects.isError && (
          <StateBlock variant="error" title="The project export could not be used">
            {projects.error.message}. The case study rows below are unaffected.
          </StateBlock>
        )}
        {!exported && projects.isSuccess && (
          <StateBlock variant="unavailable" title="Statewide project records are not available" waitingOn="the project data export">
            Filters work on the rows below and are saved in the address, so a view can be shared.
          </StateBlock>
        )}

        {active.length > 0 && (
          <ul className="chips" aria-label="Active filters">
            {active.map((c) => (
              <li key={c.key}>
                <button type="button" className="chip" aria-label={`Remove filter: ${c.label}`} onClick={() => commitFilters(c.remove(filters))}>
                  {c.label} <span aria-hidden="true">&times;</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {rows.length === 0 ? (
          <StateBlock variant="empty" title="No projects match these filters">
            Remove a filter above, or reset them all.
          </StateBlock>
        ) : (
          <div className={view === "map" ? "workspace with-map" : selected ? "workspace with-panel" : "workspace"}>
            {showList && (
              <div className="list-pane">
                {view === "table" ? (
                  <ProjectTable rows={rows} selectedKey={selected?.key ?? null} onSelect={select} />
                ) : (
                  <ProjectCards rows={rows} selectedKey={selected?.key ?? null} onSelect={select} />
                )}
              </div>
            )}
            {view === "map" && (
              <>
                <div className="list-pane compact">
                  <ProjectCards rows={rows} selectedKey={selected?.key ?? null} onSelect={select} />
                </div>
                <div className="map-pane">
                  <Suspense fallback={<StateBlock variant="loading" title="Loading map" />}>
                    <ProjectMap rows={rows} selectedKey={selected?.key ?? null} onSelect={select} />
                  </Suspense>
                  <MarkLegend />
                </div>
              </>
            )}
            {selected && <ProjectPanel row={selected} onClose={close} />}
          </div>
        )}
        {view !== "map" && <MarkLegend />}
        <Notice neutral>
          Privacy rule: small projects appear only as approximate areas, and street addresses appear only for projects of five or more homes.
        </Notice>
      </section>
    </div>
  );
}

export default function Projects() {
  return (
    <div className="page">
      <PageHead
        eyebrow="Project explorer"
        title="Entitled projects, in a list and on a map"
        lede="Filter by place, year, project type and permit status, then open a record to see exactly which public fields it comes from."
      />
      <SnapshotGate>{(s) => <Explorer s={s} />}</SnapshotGate>
    </div>
  );
}
