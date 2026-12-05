import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Scenario } from "./Scenario";

const evalJson = readFileSync(resolve(__dirname, "../../../../reports/model_evaluation.json"), "utf8");

function mount() {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(evalJson, { status: 200 })));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <Scenario homes={60} baselinePct={50} lowPct={45} highPct={50} />
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("Scenario", () => {
  it("starts at the model estimate with nothing to reset", () => {
    mount();
    expect(screen.getByRole("slider")).toHaveValue("50");
    expect(screen.getByRole("button", { name: /reset to the model estimate/i })).toBeDisabled();
    expect(screen.getByText(/nothing differs yet/i)).toBeInTheDocument();
  });

  it("states the arithmetic and that it is not a policy effect when the slider moves", () => {
    mount();
    fireEvent.change(screen.getByRole("slider"), { target: { value: "70" } });
    expect(screen.getByText(/about 12 more of these 60 homes/i)).toBeInTheDocument();
    expect(screen.getByText(/not a prediction of what any policy would do/i)).toBeInTheDocument();
    expect(screen.getByText(/outside the model's own range/i)).toBeInTheDocument();
  });

  it("reset returns the slider to the estimate", () => {
    mount();
    fireEvent.change(screen.getByRole("slider"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: /reset to the model estimate/i }));
    expect(screen.getByRole("slider")).toHaveValue("50");
  });

  it("keeps the assumptions visible and says a linked permit is not a completed home", () => {
    mount();
    expect(screen.getByText(/a linked permit is not a completed home/i)).toBeInTheDocument();
  });
});
