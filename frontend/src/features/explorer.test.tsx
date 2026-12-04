import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { axe } from "vitest-axe";
import { createMemoryRouter, RouterProvider } from "react-router";
import { routes } from "../app/router";
import { ContributionBars, FEW_COMPARABLES_N, linkedChance, ModelEstimatePanel, RiskInterval } from "../components/ModelPanel";
import { filterRows, markSize, rowsFromCaseStudy, toGeoJson, type ExplorerRow } from "../lib/explorer";
import { EMPTY_FILTERS } from "../lib/filters";
import { fetchProjects, projectRecordSchema, type ModelEstimate } from "../lib/projects";
import { snapshotSchema } from "../lib/schema";

// The map needs WebGL, which jsdom lacks. Its pure helpers are tested below; its browser behaviour is checked by screenshot.
vi.mock("../components/ProjectMap", () => ({ default: () => <div data-testid="map-stub" /> }));

const snapshotJson = readFileSync(resolve(__dirname, "../../public/data/phase1-snapshot.json"), "utf8");
const snapshot = snapshotSchema.parse(JSON.parse(snapshotJson));

// TEST-ONLY synthetic record. Coordinates are an obviously artificial point at 0,0, never a real place.
const synthetic = (over: Record<string, unknown> = {}) => ({
  id: "synthetic-1",
  jurisdiction: "Testville",
  entitled: "2021-05-01",
  unit_category: "5+",
  lower_income_units: 40,
  status: "no_link",
  location: { lat: 0, lng: 0, precision: "exact" },
  linkage: null,
  geocode_score: null,
  model: null,
  ...over,
});
const exportJson = (records: unknown[]) => JSON.stringify({ provenance: "observed", as_of: "test", snapshot_id: "test", records });

function stubFetch(projects: Response | null) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      String(url).includes("projects.json")
        ? (projects ?? new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } }))
        : new Response(snapshotJson, { status: 200 }),
    ),
  );
}
const json = (body: string, status = 200) => new Response(body, { status, headers: { "content-type": "application/json" } });

function mount(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const utils = render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, ...utils };
}
afterEach(() => vi.unstubAllGlobals());

describe("explorer without an export (real case-study rows)", () => {
  beforeEach(() => stubFetch(null));

  it("lists the three Cupertino events, labelled as a case study and not a test set", async () => {
    mount("/projects");
    expect(await screen.findByText(/not a validated local\s+test set/i)).toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Projects" })).getAllByRole("listitem")).toHaveLength(3);
    expect(await screen.findByText(/statewide project records are not available/i)).toBeInTheDocument();
  });

  it("disables Map with a reason and never renders a map", async () => {
    mount("/projects?view=map");
    const map = await screen.findByRole("button", { name: "Map" });
    expect(map).toBeDisabled();
    expect(screen.queryByTestId("map-stub")).not.toBeInTheDocument();
    expect(screen.getByText(/no location is drawn without one/i)).toBeInTheDocument();
  });

  it("select opens the detail panel via the address, shows an unavailable model state, and Escape closes it", async () => {
    const { router } = mount("/projects");
    const card = (await screen.findAllByRole("button", { name: /cupertino/i }))[0]!;
    fireEvent.click(card);
    const heading = await screen.findByRole("heading", { name: /cupertino, approved/i });
    expect(router.state.location.search).toContain("sel=cupertino-");
    expect(heading).toHaveFocus();
    expect(screen.getByText(/no model estimate for this project/i)).toBeInTheDocument();
    expect(screen.getByText(/this record may be incomplete/i)).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(router.state.location.search).not.toContain("sel="));
  });

  it("filters rows and shows an empty state when none match", async () => {
    mount("/projects?status=open");
    expect(await screen.findByText(/no projects match these filters/i)).toBeInTheDocument();
  });

  it("table view is available and lists the same rows", async () => {
    mount("/projects?view=table");
    const table = await screen.findByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(4);
  });

  it("has no axe violations", async () => {
    const { container } = mount("/projects");
    await screen.findAllByRole("button", { name: /cupertino/i });
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("explorer with a validated export (synthetic, test only)", () => {
  it("enables the map, mounts it lazily, and keeps selection in the address", async () => {
    stubFetch(json(exportJson([synthetic()])));
    const { router } = mount("/projects?view=map");
    expect(await screen.findByTestId("map-stub")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Map" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: /testville/i }));
    expect(router.state.location.search).toContain("sel=synthetic-1");
    expect(router.state.location.search).toContain("view=map");
  });

  it("refuses an export that gives a small project an exact location, and falls back to the case study", async () => {
    stubFetch(json(exportJson([synthetic({ lower_income_units: 2 })])));
    mount("/projects");
    expect(await screen.findByText(/refusing to show it/i)).toBeInTheDocument();
    expect(screen.queryByText("Testville")).not.toBeInTheDocument();
  });
});

describe("fetchProjects and schema", () => {
  it("treats 404 and an HTML fallback page as unavailable, a server error as an error", async () => {
    stubFetch(new Response("nope", { status: 404 }));
    expect(await fetchProjects("projects.json")).toEqual({ status: "unavailable" });
    stubFetch(null);
    expect(await fetchProjects("projects.json")).toEqual({ status: "unavailable" });
    stubFetch(new Response("x", { status: 500 }));
    await expect(fetchProjects("projects.json")).rejects.toThrow(/HTTP 500/);
  });

  it("accepts a small project only when its location is coarsened", () => {
    expect(projectRecordSchema.safeParse(synthetic({ lower_income_units: 2 })).success).toBe(false);
    expect(projectRecordSchema.safeParse(synthetic({ lower_income_units: 2, location: { lat: 0, lng: 0, precision: "coarse" } })).success).toBe(true);
  });

  it("rejects a model estimate outside its own interval", () => {
    const bad = { model_version: "t", p_no_linked_permit: 0.9, interval_low: 0.1, interval_high: 0.5, interval_method: "t", comparable_training_n: 10, contributions: [] };
    expect(projectRecordSchema.safeParse(synthetic({ model: bad })).success).toBe(false);
  });
});

describe("pure helpers", () => {
  const rows: ExplorerRow[] = rowsFromCaseStudy(snapshot);

  it("case-study rows carry no id from the data, no location and no invented status", () => {
    expect(rows).toHaveLength(snapshot.cohort.cupertino.length);
    expect(rows.every((r) => r.location === null && r.record === null && r.status !== "open")).toBe(true);
  });

  it("filterRows never matches an unknown status and respects year bounds", () => {
    const unknown = [{ ...rows[0]!, status: null }];
    expect(filterRows(unknown, { ...EMPTY_FILTERS, status: "linked" })).toHaveLength(0);
    expect(filterRows(rows, { ...EMPTY_FILTERS, from: 2099 })).toHaveLength(0);
    expect(filterRows(rows, { ...EMPTY_FILTERS, q: "CUPERT" })).toHaveLength(rows.length);
  });

  it("toGeoJson skips rows without coordinates; markSize is clamped and monotonic", () => {
    expect(toGeoJson(rows).features).toHaveLength(0);
    expect(toGeoJson([{ ...rows[0]!, location: { lat: 1, lng: 2, precision: "coarse" } }]).features[0]?.geometry.coordinates).toEqual([2, 1]);
    expect(markSize(0)).toBe(24);
    expect(markSize(1_000_000)).toBe(44);
    expect(markSize(100)).toBeGreaterThan(markSize(4));
  });
});

describe("model components (props only, test data)", () => {
  const est = (over: Partial<ModelEstimate> = {}): ModelEstimate => ({
    model_version: "test-0",
    p_no_linked_permit: 0.62,
    interval_low: 0.47,
    interval_high: 0.78,
    interval_method: "test method",
    comparable_training_n: 200,
    contributions: [
      { feature: "a", label: "Factor A", effect: 0.8 },
      { feature: "b", label: "Factor B", effect: -0.4 },
    ],
    ...over,
  });

  it("flips to chance-linked and rounds to 5 points", () => {
    expect(linkedChance(est())).toEqual({ point: 40, low: 20, high: 55 });
  });

  it("shows the range, comparable count and a point tick; hides the tick when comparables are few", () => {
    const { container, rerender } = render(<RiskInterval estimate={est()} />);
    expect(screen.getByText("20% to 55%")).toBeInTheDocument();
    expect(screen.getByText("200")).toBeInTheDocument();
    expect(container.querySelector(".risk-tick")).not.toBeNull();
    rerender(<RiskInterval estimate={est({ comparable_training_n: FEW_COMPARABLES_N - 1 })} />);
    expect(container.querySelector(".risk-tick")).toBeNull();
    expect(screen.getByText(/few comparables/i)).toBeInTheDocument();
  });

  it("states contribution direction in words and groups factors beyond the top five", () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ feature: `f${i}`, label: `F${i}`, effect: i % 2 ? 0.1 * i : -0.1 * i }));
    render(<ContributionBars contributions={many} />);
    expect(screen.getByText("All other factors combined")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    expect(screen.getAllByText(/chance of no permit/).length).toBe(6);
  });

  it("renders only the unavailable state, with no percentages, when there is no estimate", () => {
    const { container } = render(<ModelEstimatePanel estimate={null} />);
    expect(screen.getByText(/no validated model exists yet/i)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\d%/);
  });
});
