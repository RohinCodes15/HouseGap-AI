import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { modelSchema } from "../../lib/model";

const { phrase } = vi.hoisted(() => ({ phrase: vi.fn() }));
vi.mock("../../lib/llm", () => ({
  hasWebGPU: () => true,
  modelReady: () => false,
  loadCorpus: async () => [],
  loadModel: async () => {},
  retrieve: () => [{ id: "S1", title: "t", text: "x" }],
  phrase,
}));
import { Chat } from "./Chat";

const model = modelSchema.parse(JSON.parse(readFileSync(resolve(__dirname, "../../../../api/exports/model.json"), "utf8")));
Element.prototype.scrollTo = vi.fn(); // jsdom does not implement it
beforeEach(() => phrase.mockReset());

const ask = (q: string) => {
  fireEvent.change(screen.getByLabelText("Your question"), { target: { value: q } });
  fireEvent.click(screen.getByRole("button", { name: /^(Ask|Thinking)$/ }));
};
const RULE = /chance that a building permit is linked/;

it("answers with the rules until the user turns the AI on, then uses the AI wording", async () => {
  render(<Chat model={model} evaluation={null} snapshot={null} />);

  ask("40 affordable homes in Santa Clara");
  expect(await screen.findByText(RULE)).toBeInTheDocument();
  expect(phrase).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: /Turn on AI wording/ }));
  expect(await screen.findByText(/AI wording is on/)).toBeInTheDocument();

  // A rule answer is shown as is, even with the AI on.
  ask("60 affordable homes in Santa Clara");
  expect(await screen.findAllByText(RULE)).toHaveLength(2);
  expect(phrase).not.toHaveBeenCalled();

  // A question no rule covers goes to the AI, with no model facts attached.
  phrase.mockResolvedValueOnce("Spoken answer.");
  ask("tell me something interesting");
  expect(await screen.findByText("Spoken answer.")).toBeInTheDocument();
  expect(phrase.mock.calls[0]![2]).toBeUndefined();
});

it("keeps the rule answer when the AI's reply is rejected", async () => {
  render(<Chat model={model} evaluation={null} snapshot={null} />);
  fireEvent.click(screen.getByRole("button", { name: /Turn on AI wording/ }));
  await screen.findByText(/AI wording is on/);

  phrase.mockResolvedValueOnce(null);
  ask("tell me something interesting");
  expect(await screen.findByText(/will not guess/)).toBeInTheDocument();
});
