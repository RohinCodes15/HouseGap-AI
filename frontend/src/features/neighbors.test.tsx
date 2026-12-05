import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createMemoryRouter, RouterProvider } from "react-router";
import { axe } from "vitest-axe";
import { routes } from "../app/router";
import { peersSchema } from "../lib/peers";

const peersJson = readFileSync(resolve(__dirname, "../../public/data/peers.json"), "utf8");
const peers = JSON.parse(peersJson);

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

describe("neighbors", () => {
  it("accepts the synced baseline file", () => {
    expect(peersSchema.safeParse(peers).success).toBe(true);
  });

  it("shows Cupertino's rank and concentration from the file, not typed values", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(peersJson, { status: 200 })));
    const { container } = mount("/neighbors");
    const c6 = peers.rhna.cycle6;
    expect(await screen.findByText(`${c6.focus_rank} of ${c6.of}`)).toBeInTheDocument();
    const cup = peers.projects_2018_2023.find((r: { jurisdiction: string }) => r.jurisdiction === "CUPERTINO");
    expect(screen.getAllByText(`${(cup.largest_project_share * 100).toFixed(1)}%`).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole("button", { name: /cupertino \(focus\)/i })[0]!);
    expect(screen.getByText(/cupertino: .* lower-income homes reported/i)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows an unavailable state, and no figures, when the file is missing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 404 })));
    mount("/neighbors");
    expect(await screen.findByText(/neighbour comparison is not available/i)).toBeInTheDocument();
    expect(screen.queryByText(/\d+ of \d+/)).not.toBeInTheDocument();
  });
});
