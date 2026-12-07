// Comparison of a returned value with the lesson's expected value, for the `function` and
// `class` checks (docs/content-model.md §5.2–§5.3).
import type { ExpectedType, JsonValue } from "../content/types";
import { isClose } from "./output";

/** A Python value as encoded by harness.py `_encode`. */
export type EncodedValue =
  | null
  | boolean
  | number
  | string
  | EncodedValue[]
  | { $tuple: EncodedValue[] }
  | { $set: EncodedValue[] }
  | { $dict: Record<string, EncodedValue> }
  | { $opaque: string };

function tagged<K extends string>(
  value: unknown,
  tag: K,
): unknown[] | Record<string, unknown> | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value) || !(tag in value)) {
    return undefined;
  }
  return (value as Record<K, unknown[] | Record<string, unknown>>)[tag];
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === "number") return value;
  // In Python bool is a subclass of int: True == 1 and False == 0.
  if (typeof value === "boolean") return value ? 1 : 0;
  return undefined;
}

function listsEqual(expected: JsonValue[], actual: EncodedValue[]): boolean {
  return (
    actual.length === expected.length &&
    expected.every((item, index) => valuesEqual(item, actual[index] as EncodedValue))
  );
}

/** Set equality: every element of each side has an equal element on the other side. */
function setsEqual(expected: JsonValue[], actual: EncodedValue[]): boolean {
  return (
    expected.every((e) => actual.some((a) => valuesEqual(e, a))) &&
    actual.every((a) => expected.some((e) => valuesEqual(e, a)))
  );
}

/**
 * Mirrors Python's `expected == actual` for values JSON can express, with float tolerance.
 * Integers compare exactly; if either side is fractional the 1e-9 tolerance applies.
 * With `expectedType`, `expected` is a JSON array and the actual value must be a tuple
 * (same order) or a set/frozenset (any order).
 */
export function valuesEqual(
  expected: JsonValue,
  actual: EncodedValue,
  expectedType?: ExpectedType,
): boolean {
  if (expectedType === "tuple") {
    const items = tagged(actual, "$tuple");
    return (
      Array.isArray(expected) &&
      Array.isArray(items) &&
      listsEqual(expected, items as EncodedValue[])
    );
  }
  if (expectedType === "set") {
    const items = tagged(actual, "$set");
    return (
      Array.isArray(expected) &&
      Array.isArray(items) &&
      setsEqual(expected, items as EncodedValue[])
    );
  }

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

  // Tagged values ($tuple, $set, $opaque) are not arrays, so they never equal a JSON list.
  if (Array.isArray(expected)) return Array.isArray(actual) && listsEqual(expected, actual);

  // expected is a JSON object, which only equals a Python dict.
  const actualDict = tagged(actual, "$dict");
  if (typeof expected !== "object" || !actualDict || Array.isArray(actualDict)) return false;
  const dict = actualDict as Record<string, EncodedValue>;
  const keys = Object.keys(expected);
  if (keys.length !== Object.keys(dict).length) return false;
  return keys.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(dict, key) &&
      valuesEqual(expected[key] as JsonValue, dict[key] as EncodedValue),
  );
}
