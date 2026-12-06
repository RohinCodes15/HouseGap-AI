import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createMemoryRouter, RouterProvider } from "react-router";
import { routes } from "./router";

vi.mock("../components/CityMap", () => ({ CityMap: () => <div>map</div> }));

const data = (name: string) => readFileSync(resolve(__dirname, "../../public/data", name), "utf8");
const FILES: Record<string, string> = Object.fromEntries(
  ["model.json", "model_evaluation.json", "peers.json", "cupertino_map.json"].map((n) => [n, data(n)]),
);

function mount(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
}

beforeEach(() =>
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const name = String(url).split("/").pop()!;
    return FILES[name] ? new Response(FILES[name], { status: 200 }) : new Response("missing", { status: 404 });
  })),
);
afterEach(() => vi.unstubAllGlobals());

describe("map page", () => {
  it("finds The Rise by address and shows the model's risk", async () => {
    mount("/");
    fireEvent.change(await screen.findByRole("searchbox", { name: /find any cupertino address/i }), { target: { value: "wolfe" } });
    fireEvent.click(await screen.findByRole("button", { name: /wolfe/i }));
    expect((await screen.findAllByText(/chance of no building permit/i)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/high risk/i).length).toBeGreaterThan(0);
  });
});

describe("email page", () => {
  it("builds a mailto to the council with the chosen project", async () => {
    mount("/email");
    fireEvent.click(await screen.findByRole("radio", { name: /ask about one project/i }));
    const select = await screen.findByRole("combobox", { name: /which project/i });
    const wolfe = [...select.querySelectorAll("option")].find((o) => /wolfe/i.test(o.textContent ?? ""))!;
    fireEvent.change(select, { target: { value: wolfe.value } });
    const link = screen.getByRole("link", { name: /mail app/i });
    expect(link.getAttribute("href")).toMatch(/^mailto:PublicComment@Cupertino\.Gov\?subject=/);
    expect(screen.getByRole("link", { name: /gmail/i }).getAttribute("href")).toMatch(/^https:\/\/mail\.google\.com\/mail\/\?view=cm/);
    expect(decodeURIComponent(link.getAttribute("href")!)).toMatch(/chance of no building permit/);
  });
});

describe("how it works", () => {
  it("shows the accuracy table", async () => {
    mount("/how");
    expect((await screen.findAllByText(/santa clara county/i)).length).toBeGreaterThan(0);
  });
});
