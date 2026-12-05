import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { axe } from "vitest-axe";
import { createMemoryRouter, RouterProvider } from "react-router";
import { routes } from "../app/router";
import { lowerIncome } from "../lib/data";
import { snapshotSchema } from "../lib/schema";

const snapshotJson = readFileSync(resolve(__dirname, "../../public/data/phase1-snapshot.json"), "utf8");
const modelJson = readFileSync(resolve(__dirname, "../../public/data/model.json"), "utf8");
const snapshot = snapshotSchema.parse(JSON.parse(snapshotJson));
const { target, reported } = lowerIncome(snapshot.rhna.cupertino_cycle6);
const fmt = (n: number) => n.toLocaleString("en-US");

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

beforeEach(() => vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(String(url).includes("model.json") ? modelJson : snapshotJson, { status: 200 }))));
afterEach(() => vi.unstubAllGlobals());

async function addProject(homes: string) {
  const form = (await screen.findByRole("heading", { name: "Add a hypothetical project" })).closest("form")!;
  fireEvent.change(within(form).getByLabelText("Lower-income homes"), { target: { value: homes } });
  fireEvent.click(within(form).getByRole("button", { name: "Add project" }));
}

describe("scenario simulator, empty state", () => {
  it("starts empty, with the observed remaining target from the snapshot and no invented projects", async () => {
    mount("/scenarios");
    expect(await screen.findByText(fmt(target - reported))).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Hypothetical projects" })).not.toBeInTheDocument();
    expect(screen.getByText(/add a hypothetical project to see/i)).toBeInTheDocument();
  });

  it("rejects missing or out-of-range homes with an alert and adds nothing", async () => {
    mount("/scenarios");
    await addProject("");
    expect(await screen.findByRole("alert")).toHaveTextContent(/whole number/i);
    await addProject("99999");
    expect(screen.queryByRole("list", { name: "Hypothetical projects" })).not.toBeInTheDocument();
  });
});

describe("scenario simulator, with projects", () => {
  it("adds a project, writes it to the address, and shows starting chance as observed history with a model gap", async () => {
    const { router } = mount("/scenarios");
    await addProject("100");
    const list = await screen.findByRole("list", { name: "Hypothetical projects" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    await waitFor(() => expect(router.state.location.search).toContain("p="));
    expect(within(list).getByText(/statewide .* projects had a linked building permit within 730 days/i)).toBeInTheDocument();
    const modelLine = screen.getByText(/each project shows the model's estimate/i);
    expect(modelLine.textContent).not.toMatch(/\d%/);
  });

  it("hides the 'your chances' comparison until a chance is changed, then shows difference and shortfall", async () => {
    mount("/scenarios");
    await addProject("100");
    expect(screen.queryByText("Your chances")).not.toBeInTheDocument();
    expect(screen.getByText(/the starting chances held/i)).toBeInTheDocument();

    fireEvent.change(screen.getByRole("slider"), { target: { value: "100" } });
    expect(await screen.findByText("Your chances")).toBeInTheDocument();
    expect(screen.getByText(/difference, your chances minus starting/i)).toBeInTheDocument();
    expect(screen.getByText(/if your chances held \(hypothetical\)/i)).toBeInTheDocument();
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", expect.stringMatching(/100 percent, your assumption/));
  });

  it("reset returns a row to its starting chance and the comparison disappears", async () => {
    mount("/scenarios");
    await addProject("100");
    const slider = screen.getByRole("slider") as HTMLInputElement;
    const startValue = slider.value;
    fireEvent.change(slider, { target: { value: "99" } });
    fireEvent.click(screen.getByRole("button", { name: /reset .* to its starting chance/i }));
    expect((screen.getByRole("slider") as HTMLInputElement).value).toBe(startValue);
    expect(screen.queryByText("Your chances")).not.toBeInTheDocument();
  });

  it("removes a project and clears all", async () => {
    mount("/scenarios");
    await addProject("10");
    await addProject("20");
    fireEvent.click(screen.getAllByRole("button", { name: /^remove project/i })[0]!);
    expect(within(screen.getByRole("list", { name: "Hypothetical projects" })).getAllByRole("listitem")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Clear projects" }));
    expect(screen.queryByRole("list", { name: "Hypothetical projects" })).not.toBeInTheDocument();
  });

  it("restores a scenario from the address", async () => {
    mount("/scenarios?p=5%2B%7C250%7C40");
    const slider = (await screen.findByRole("slider")) as HTMLInputElement;
    expect(slider.value).toBe("40");
  });
});

describe("scenario simulator, honesty and accessibility", () => {
  it("never calls permits completed homes, and labels every assumption as hypothetical", async () => {
    mount("/scenarios?p=5%2B%7C250%7C40");
    await screen.findByRole("slider");
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/a permit is not a completed home/i);
    expect(text).toMatch(/not predictions/i);
    expect(text).not.toMatch(/\b(will build|will deliver|delivered|will cause|guarantee)/i);
    expect(screen.getAllByText(/hypothetical/i).length).toBeGreaterThan(0);
  });

  it("the One project view compares two model estimates side by side", async () => {
    mount("/scenarios");
    fireEvent.click(await screen.findByRole("button", { name: "One project" }));
    expect(await screen.findByText(/Project with your change/i)).toBeInTheDocument();
    expect(screen.getAllByText(/no linked permit within 730 days/i).length).toBeGreaterThan(1);
  });

  it("has no axe violations with projects and a changed chance", async () => {
    const { container } = mount("/scenarios?p=5%2B%7C250%7C40&p=ADU%7C12%7C");
    await screen.findAllByRole("slider");
    expect(await axe(container)).toHaveNoViolations();
  });
});
