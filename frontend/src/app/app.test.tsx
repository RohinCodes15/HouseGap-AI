import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createMemoryRouter, RouterProvider } from "react-router";
import { axe } from "vitest-axe";
import { routes } from "./router";

const data = (name: string) => readFileSync(resolve(__dirname, "../../public/data", name), "utf8");
const FILES: Record<string, string> = {
  "model.json": data("model.json"),
  "model_evaluation.json": data("model_evaluation.json"),
  "peers.json": data("peers.json"),
};

function mount(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

beforeEach(() =>
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const name = String(url).split("/").pop()!;
    return FILES[name] ? new Response(FILES[name], { status: 200 }) : new Response("missing", { status: 404 });
  })),
);
afterEach(() => vi.unstubAllGlobals());

describe("pages", () => {
  it.each([
    ["/", /approved is not the same as built/i, /13th of 16/i],
    ["/check", /check a project/i, /chance of no building permit/i],
    ["/cupertino", /^cupertino$/i, /wolfe/i],
    ["/action", /action plan/i, /copy letter/i],
    ["/how", /how it works/i, /santa clara county \(never seen/i],
  ])("%s renders real content and passes axe", async (path, heading, text) => {
    const { container } = mount(path);
    expect(await screen.findByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
    expect((await screen.findAllByText(text)).length).toBeGreaterThan(0);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("re-scores when a project detail changes", async () => {
    mount("/check");
    const big = await screen.findByText(/chance of no building permit/i);
    const before = big.textContent;
    fireEvent.click(screen.getByRole("checkbox", { name: /rental/i }));
    expect(screen.getByText(/chance of no building permit/i).textContent).not.toBe(before);
  });

  it("shows an error, not a number, when the model is missing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("missing", { status: 404 })));
    mount("/check");
    expect(await screen.findByText(/model file could not be loaded/i)).toBeInTheDocument();
    expect(screen.queryByText(/chance of no building permit/i)).not.toBeInTheDocument();
  });
});
