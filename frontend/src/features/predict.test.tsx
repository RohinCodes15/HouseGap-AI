import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { evaluationSchema } from "../lib/model";
import { Accuracy } from "./Predict";

const evalJson = readFileSync(resolve(__dirname, "../../../reports/model_evaluation.json"), "utf8");

function mountAccuracy() {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(evalJson, { status: 200 })));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <Accuracy />
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("evaluation schema", () => {
  it("accepts the real model_evaluation.json including calibration", () => {
    const parsed = evaluationSchema.safeParse(JSON.parse(evalJson));
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.calibration_test_2023?.length).toBe(5);
  });
});

describe("Accuracy panel", () => {
  it("shows the 2023 calibration table with the optimism finding", async () => {
    mountAccuracy();
    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(6);
    const chance = (r: HTMLElement) => Number(within(r).getAllByRole("cell")[0]!.textContent!.replace("%", ""));
    expect(chance(rows[1]!)).toBeLessThan(chance(rows[5]!));
    expect(screen.getByText(/too optimistic in every group/i)).toBeInTheDocument();
  });

  it("states that no Cupertino-specific accuracy is claimed", async () => {
    mountAccuracy();
    expect(await screen.findByText(/no accuracy is claimed for Cupertino alone/i)).toBeInTheDocument();
  });
});
