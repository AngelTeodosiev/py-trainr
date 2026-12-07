// Output comparison for the `output` check (docs/content-model.md §6).

/**
 * Normalize program output before comparing:
 * CRLF/CR become LF, trailing whitespace on each line is removed,
 * trailing blank lines are removed.
 */
export function normalizeOutput(text: string): string {
  const lines = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""));
  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines.join("\n");
}

export const FLOAT_TOLERANCE = 1e-9;

/** Like Python's math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9). */
export function isClose(a: number, b: number, tolerance = FLOAT_TOLERANCE): boolean {
  if (a === b) return true;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  const diff = Math.abs(a - b);
  return diff <= Math.max(tolerance * Math.max(Math.abs(a), Math.abs(b)), tolerance);
}

// A number token: optional minus, digits with optional fraction, optional exponent.
const NUMBER = /(-?(?:\d+\.\d*|\.\d+|\d+)(?:[eE][-+]?\d+)?)/;

function isFloatToken(token: string): boolean {
  return /[.eE]/.test(token);
}

/**
 * True when the actual output matches the expected output.
 * After normalization the texts must match exactly, except that numbers in
 * the same position are compared with a 1e-9 tolerance when at least one of
 * them is written as a float (integers must match exactly).
 */
export function outputsMatch(expected: string, actual: string): boolean {
  const want = normalizeOutput(expected);
  const got = normalizeOutput(actual);
  if (want === got) return true;

  // split() with a capture group alternates text, number, text, number, ...
  const wantParts = want.split(NUMBER);
  const gotParts = got.split(NUMBER);
  if (wantParts.length !== gotParts.length) return false;

  return wantParts.every((part, index) => {
    const other = gotParts[index] as string;
    const isNumberSlot = index % 2 === 1;
    if (!isNumberSlot || part === other) return part === other;
    if (!isFloatToken(part) && !isFloatToken(other)) return false;
    return isClose(Number(part), Number(other));
  });
}
