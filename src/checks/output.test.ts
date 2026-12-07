import { describe, expect, it } from "vitest";
import { isClose, normalizeOutput, outputsMatch } from "./output";

describe("normalizeOutput", () => {
  it("converts CRLF and CR to LF", () => {
    expect(normalizeOutput("a\r\nb\rc")).toBe("a\nb\nc");
  });

  it("strips trailing whitespace on every line", () => {
    expect(normalizeOutput("a  \nb\t\nc ")).toBe("a\nb\nc");
  });

  it("removes trailing blank lines", () => {
    expect(normalizeOutput("a\nb\n\n  \n\n")).toBe("a\nb");
  });

  it("keeps leading and inner whitespace and inner blank lines", () => {
    expect(normalizeOutput("  a  b\n\nc\n")).toBe("  a  b\n\nc");
  });

  it("normalizes empty output to an empty string", () => {
    expect(normalizeOutput("\n\n")).toBe("");
  });
});

describe("outputsMatch", () => {
  it("ignores trailing whitespace and trailing blank lines", () => {
    expect(outputsMatch("Hello, Ana!\n", "Hello, Ana!   \n\n")).toBe(true);
  });

  it("is case sensitive and keeps inner spaces significant", () => {
    expect(outputsMatch("Hello, Ana!", "hello, Ana!")).toBe(false);
    expect(outputsMatch("Hello, Ana!", "Hello,  Ana!")).toBe(false);
  });

  it("compares floats with a 1e-9 tolerance", () => {
    expect(outputsMatch("0.3", "0.30000000000000004")).toBe(true);
    expect(outputsMatch("Total: 1.5 EUR", "Total: 1.5000000001 EUR")).toBe(true);
    expect(outputsMatch("0.3", "0.31")).toBe(false);
  });

  it("compares integers exactly", () => {
    expect(outputsMatch("100000000000", "100000000001")).toBe(false);
    expect(outputsMatch("10", "10.0")).toBe(true);
  });

  it("fails when the surrounding text differs", () => {
    expect(outputsMatch("x = 1.0", "y = 1.0")).toBe(false);
    expect(outputsMatch("1 2", "1 2 3")).toBe(false);
  });
});

describe("isClose", () => {
  it("handles values around zero with the absolute tolerance", () => {
    expect(isClose(0, 1e-10)).toBe(true);
    expect(isClose(0, 1e-8)).toBe(false);
  });

  it("never treats NaN or infinities as close to finite numbers", () => {
    expect(isClose(Number.NaN, Number.NaN)).toBe(false);
    expect(isClose(Number.POSITIVE_INFINITY, 1e308)).toBe(false);
  });
});
