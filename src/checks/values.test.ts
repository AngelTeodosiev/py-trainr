import { describe, expect, it } from "vitest";
import { valuesEqual } from "./values";

describe("valuesEqual (Python == for JSON values)", () => {
  it("compares integers exactly", () => {
    expect(valuesEqual(9, 9)).toBe(true);
    expect(valuesEqual(9, 6)).toBe(false);
  });

  it("compares floats with tolerance", () => {
    expect(valuesEqual(0.3, 0.1 + 0.2)).toBe(true);
    expect(valuesEqual(0.3, 0.31)).toBe(false);
  });

  it("treats bool like int, as Python does", () => {
    expect(valuesEqual(true, true)).toBe(true);
    expect(valuesEqual(1, true)).toBe(true);
    expect(valuesEqual(false, 1)).toBe(false);
  });

  it("does not equate strings and numbers", () => {
    expect(valuesEqual("9", 9)).toBe(false);
    expect(valuesEqual(9, "9")).toBe(false);
  });

  it("compares None/null", () => {
    expect(valuesEqual(null, null)).toBe(true);
    expect(valuesEqual(null, 0)).toBe(false);
  });

  it("compares lists element by element", () => {
    expect(valuesEqual([1, [2, "a"]], [1, [2, "a"]])).toBe(true);
    expect(valuesEqual([1, 2], [1, 2, 3])).toBe(false);
    expect(valuesEqual([1, 2], [2, 1])).toBe(false);
  });

  it("compares dicts regardless of key order", () => {
    expect(valuesEqual({ a: 1, b: [2] }, { $dict: { b: [2], a: 1 } })).toBe(true);
    expect(valuesEqual({ a: 1 }, { $dict: { a: 1, b: 2 } })).toBe(false);
    expect(valuesEqual({ a: 1 }, [1])).toBe(false);
  });

  it("never equates opaque Python values (tuples, sets, objects)", () => {
    expect(valuesEqual([1, 2], { $opaque: "(1, 2)" })).toBe(false);
    expect(valuesEqual("(1, 2)", { $opaque: "(1, 2)" })).toBe(false);
  });
});
