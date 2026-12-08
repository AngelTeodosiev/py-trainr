import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio, customProperties } from "./contrast";

const css = readFileSync(join(import.meta.dirname, "..", "theme.css"), "utf8");
const blocks = customProperties(css);
const light = blocks.get(':root, :root[data-theme="light"]') ?? {};
const dark = blocks.get(':root[data-theme="dark"]') ?? {};
const systemDark = blocks.get(":root:not([data-theme])") ?? {};

/** Body text and small UI text: 4.5:1. */
const TEXT = 4.5;
/** UI component boundaries, focus rings and large text: 3:1. */
const UI = 3;

const codeTokens = [
  "--code-text",
  "--code-keyword",
  "--code-string",
  "--code-comment",
  "--code-number",
  "--code-function",
  "--code-punctuation",
];
const surfaces = ["--color-bg", "--color-surface", "--color-surface-muted"];

/** [foreground, background, minimum ratio]; docs/ux.md §7 lists the measured values. */
export const PAIRS: [string, string, number][] = [
  ...surfaces.flatMap((bg): [string, string, number][] => [
    ["--color-text", bg, TEXT],
    ["--color-text-muted", bg, TEXT],
    ["--color-heading", bg, TEXT],
    ["--color-link", bg, TEXT],
    ["--color-success", bg, TEXT],
    ["--color-error", bg, TEXT],
    ["--color-border", bg, UI],
    ["--color-focus", bg, UI],
    ...codeTokens.map((token): [string, string, number] => [token, bg, TEXT]),
  ]),
  ["--color-on-accent", "--color-accent", TEXT],
  ["--color-on-primary", "--color-primary", TEXT],
  ["--color-on-gold", "--color-gold", TEXT],
  ["--color-text", "--color-info-bg", TEXT],
  ["--color-success", "--color-success-bg", TEXT],
  ["--color-error", "--color-error-bg", TEXT],
  ["--color-text", "--color-success-bg", TEXT],
  ["--color-text", "--color-error-bg", TEXT],
  ["--color-on-badge", "--color-badge", TEXT],
];

describe.each([
  ["light", light],
  ["dark", dark],
])("%s theme", (_name, theme) => {
  it.each(PAIRS)("%s on %s ≥ %d:1", (fg, bg, minimum) => {
    const foreground = theme[fg];
    const background = theme[bg];
    expect(foreground, fg).toBeDefined();
    expect(background, bg).toBeDefined();
    expect(contrastRatio(foreground as string, background as string)).toBeGreaterThanOrEqual(
      minimum,
    );
  });
});

describe("theme.css", () => {
  it("defines the same tokens in both themes", () => {
    expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort());
  });

  it("uses the same dark values for the system setting and the manual choice", () => {
    expect(systemDark).toEqual(dark);
  });

  it("keeps the brand colors from the logo", () => {
    const root = blocks.get(":root") ?? {};
    expect(root).toMatchObject({
      "--brand-navy-900": "#001b3d",
      "--brand-navy-700": "#002e7e",
      "--brand-gold-400": "#fdcc02",
      "--brand-blue-500": "#0078e4",
      "--brand-white": "#ffffff",
    });
  });
});

describe("contrastRatio", () => {
  it("matches known values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    // White on brand blue is below 4.5:1, which is why --color-accent is darker.
    expect(contrastRatio("#0078e4", "#ffffff")).toBeCloseTo(4.37, 2);
  });
});
