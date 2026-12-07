// Comparison of a function's return value with the lesson's expected value,
// for the `function` check (docs/content-model.md §5.2).
import type { JsonValue } from "../content/types";
import { isClose } from "./output";

/** A Python return value as encoded by harness.py `_encode`. */
export type EncodedValue =
  | null
  | boolean
  | number
  | string
  | EncodedValue[]
  | { $dict: Record<string, EncodedValue> }
  | { $opaque: string };

function isTagged<K extends string>(value: unknown, tag: K): value is Record<K, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) && tag in value;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === "number") return value;
  // In Python bool is a subclass of int: True == 1 and False == 0.
  if (typeof value === "boolean") return value ? 1 : 0;
  return undefined;
}

/**
 * Mirrors Python's `expected == actual` for values that JSON can express,
 * with float tolerance. Integers compare exactly; if either side is
 * fractional the 1e-9 tolerance applies.
 */
export function valuesEqual(expected: JsonValue, actual: EncodedValue): boolean {
  if (isTagged(actual, "$opaque")) return false;

  const expectedNumber = asNumber(expected);
  const actualNumber = asNumber(actual);
  if (expectedNumber !== undefined || actualNumber !== undefined) {
    if (expectedNumber === undefined || actualNumber === undefined) return false;
    if (Number.isInteger(expectedNumber) && Number.isInteger(actualNumber)) {
      return expectedNumber === actualNumber;
    }
    return isClose(expectedNumber, actualNumber);
  }

  if (expected === null || typeof expected === "string") return expected === actual;

  if (Array.isArray(expected)) {
    return (
      Array.isArray(actual) &&
      actual.length === expected.length &&
      expected.every((item, index) => valuesEqual(item, actual[index] as EncodedValue))
    );
  }

  // expected is a JSON object, which only equals a Python dict.
  if (typeof expected !== "object" || !isTagged(actual, "$dict")) return false;
  const actualDict = actual.$dict as Record<string, EncodedValue>;
  const keys = Object.keys(expected);
  if (keys.length !== Object.keys(actualDict).length) return false;
  return keys.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(actualDict, key) &&
      valuesEqual(expected[key] as JsonValue, actualDict[key] as EncodedValue),
  );
}
