import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createMemoryRouter, RouterProvider } from "react-router";
import { axe } from "vitest-axe";
import { Stat } from "../components/Panels";
import { StateBlock } from "../components/StateBlock";
import { snapshotSchema } from "../lib/schema";
import { routes } from "./router";

const snapshotJson = readFileSync(resolve(__dirname, "../../public/data/phase1-snapshot.json"), "utf8");

function mount(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("snapshot schema", () => {
  it("accepts the synced Phase 1 snapshot", () => {
    expect(snapshotSchema.safeParse(JSON.parse(snapshotJson)).success).toBe(true);
  });
  it("rejects a snapshot with a missing section", () => {
    const broken = JSON.parse(snapshotJson);
    delete broken.cohort;
    expect(snapshotSchema.safeParse(broken).success).toBe(false);
  });
});

describe("provenance is required", () => {
  it("fails to type-check without provenance (checked by tsc)", () => {
    // @ts-expect-error provenance and source are required props
    const el = <Stat value="1" label="x" />;
    expect(el).toBeTruthy();
  });
});

describe("states", () => {
  it.each([
    ["loading", "status"],
    ["empty", "status"],
    ["unavailable", "status"],
    ["error", "alert"],
  ] as const)("%s uses role %s", (variant, role) => {
    render(<StateBlock variant={variant} title="Title" />);
    expect(screen.getByRole(role)).toBeInTheDocument();
  });
});

describe("routes", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(snapshotJson, { status: 200 })));
  });

  it.each([
    ["/", /approved is not/i],
    ["/dashboard", /cupertino, in the context/i],
    ["/projects", /entitled projects, in a list/i],
    ["/projects/abc", /project not found/i],
    ["/predict", /how likely is one project/i],
    ["/scenarios", /what if more projects got a permit/i],
    ["/methodology", /what this is built on/i],
  ])("%s renders its heading and passes axe", async (path, heading) => {
    const { container } = mount(path);
    expect(await screen.findByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("status", { busy: true })).not.toBeInTheDocument());
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows an error state, and no figures, when the snapshot fails to load", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    mount("/dashboard");
    expect(await screen.findByText(/data snapshot could not be loaded/i)).toBeInTheDocument();
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });

  it("unknown path renders the not-found state", async () => {
    mount("/nowhere");
    expect(await screen.findByText(/that page does not exist/i)).toBeInTheDocument();
  });
});
