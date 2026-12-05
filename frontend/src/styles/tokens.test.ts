import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const css = readFileSync(resolve(__dirname, "tokens.css"), "utf8");
const token = (name: string): string => {
  const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m?.[1]) throw new Error(`token --color-${name} missing or not a 6-digit hex`);
  return m[1];
};

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe("design token contrast (WCAG 2.2)", () => {
  const grounds = ["paper", "surface"];
  const text = ["ink", "ink-muted", "observed", "modeled", "hypothetical", "alert", "link"];

  it.each(grounds.flatMap((g) => text.map((t) => [t, g] as const)))("text %s on %s is at least 4.5:1", (t, g) => {
    expect(ratio(token(t), token(g))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(grounds)("border-strong on %s is at least 3:1 (non-text)", (g) => {
    expect(ratio(token("border-strong"), token(g))).toBeGreaterThanOrEqual(3);
  });

  it.each(["observed", "modeled", "hypothetical"])("%s badge text on its wash is at least 4.5:1", (k) => {
    expect(ratio(token(k), token(`${k}-wash`))).toBeGreaterThanOrEqual(4.5);
  });

  it("button text (paper on ink) is at least 4.5:1", () => {
    expect(ratio(token("paper"), token("ink"))).toBeGreaterThanOrEqual(4.5);
  });
});

describe("obsidian stage tokens (landing, WCAG 2.2)", () => {
  const dark = css.slice(css.indexOf('html[data-stage="dark"]'));
  const d = (name: string): string => {
    const m = dark.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
    if (!m?.[1]) throw new Error(`dark token --color-${name} missing`);
    return m[1];
  };
  const names = ["ink", "ink-muted", "observed", "modeled", "hypothetical", "alert", "link"];
  it.each(["paper", "surface"].flatMap((g) => names.map((t) => [t, g] as const)))("dark text %s on %s is at least 4.5:1", (t, g) => {
    expect(ratio(d(t), d(g))).toBeGreaterThanOrEqual(4.5);
  });
  it.each(["observed", "modeled", "hypothetical"])("dark %s on its wash is at least 4.5:1", (k) => {
    expect(ratio(d(k), d(`${k}-wash`))).toBeGreaterThanOrEqual(4.5);
  });
  it("dark border-strong on surface is at least 3:1", () => {
    expect(ratio(d("border-strong"), d("surface"))).toBeGreaterThanOrEqual(3);
  });
});
