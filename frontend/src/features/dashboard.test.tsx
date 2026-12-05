import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createMemoryRouter, RouterProvider } from "react-router";
import { routes } from "../app/router";
import { HorizontalBars } from "../components/Bars";

const snapshotJson = readFileSync(resolve(__dirname, "../../public/data/phase1-snapshot.json"), "utf8");
const snapshot = JSON.parse(snapshotJson);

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

beforeEach(() => vi.stubGlobal("fetch", vi.fn(async () => new Response(snapshotJson, { status: 200 }))));
afterEach(() => vi.unstubAllGlobals());

describe("HorizontalBars", () => {
  const items = [
    { id: "a", label: "Alpha", value: 0.5, valueLabel: "50%", n: 10, readout: "Alpha detail sentence." },
    { id: "b", label: "Beta", value: 0.25, valueLabel: "25%", n: 4, readout: "Beta detail sentence." },
  ];

  it("shows the prompt, then the selected row's detail, then toggles off", () => {
    render(<HorizontalBars items={items} caption="Test bars" prompt="Pick one." />);
    expect(screen.getByText("Pick one.")).toBeInTheDocument();
    const alpha = screen.getByRole("button", { name: /alpha/i });
    fireEvent.click(alpha);
    expect(alpha).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Alpha detail sentence.")).toBeInTheDocument();
    fireEvent.click(alpha);
    expect(alpha).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Pick one.")).toBeInTheDocument();
  });
});

describe("dashboard", () => {
  it("renders delivery figures derived from the snapshot, not typed values", async () => {
    mount("/dashboard");
    const homes = snapshot.cohort.by_unit_cat.reduce((n: number, c: { units: number }) => n + c.units, 0);
    expect((await screen.findAllByText(homes.toLocaleString("en-US"))).length).toBeGreaterThan(0);
  });

  it("selecting a year bar shows that year's detail and marks the last year as a partial window", async () => {
    mount("/dashboard");
    const last = snapshot.cohort.by_entitlement_year.at(-1);
    const col = await screen.findByRole("button", { name: new RegExp(`${last.ent_year}\\*`) });
    fireEvent.click(col);
    expect(screen.getByText(/only just closed, so late-reported permits may be missing/i)).toBeInTheDocument();
  });

  it("small-sample categories carry a warning in their readout", async () => {
    mount("/dashboard");
    fireEvent.click(await screen.findByRole("button", { name: /mobile home/i }));
    const readout = screen.getAllByText(/small sample \(fewer than/i);
    expect(readout).toHaveLength(1);
  });

  it("cycle toggle switches to the compare view", async () => {
    mount("/dashboard");
    fireEvent.click(await screen.findByRole("button", { name: "Compare" }));
    expect(screen.getAllByText("5th cycle").length).toBeGreaterThan(0);
    expect(screen.getByText(/bars stop at the target/i)).toBeInTheDocument();
  });
});
