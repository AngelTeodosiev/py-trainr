import { describe, expect, it } from "vitest";
import type { FunctionCheck } from "../content/types";
import {
  checkFunction,
  checkOutput,
  runCode,
  type PythonBridge,
  type RawFunctionRun,
  type RawRun,
} from "./engine";

const clock = () => 0;

const sqCheck: FunctionCheck = {
  type: "function",
  name: "sq",
  cases: [
    { args: [3], expected: 9 },
    { args: [-2], expected: 4 },
    { args: [0], expected: 0, hidden: true },
  ],
};

function bridgeWith(overrides: Partial<PythonBridge>): PythonBridge {
  return {
    run: () => ({ stdout: "", stderr: "", error: null }),
    callFunction: () => ({ stdout: "", stderr: "", error: null, calls: [] }),
    ...overrides,
  };
}

/** Simulates the harness calling `fn` for each case. */
function fakeCalls(fn: (x: number) => number): RawFunctionRun {
  return {
    stdout: "",
    stderr: "",
    error: null,
    calls: sqCheck.cases.map((c) => {
      const value = fn(c.args?.[0] as number);
      return {
        label: `sq(${String(c.args?.[0])})`,
        expectedRepr: String(c.expected),
        actualRepr: String(value),
        raised: false,
        actual: value,
      };
    }),
  };
}

describe("function check", () => {
  it("passes when every case returns the expected value", () => {
    const bridge = bridgeWith({ callFunction: () => fakeCalls((x) => x * x) });
    const result = checkFunction(bridge, "code", sqCheck, "", clock);
    expect(result.passed).toBe(true);
    expect(result.cases.map((c) => c.passed)).toEqual([true, true, true]);
    expect(result.cases[2]?.hidden).toBe(true);
  });

  it("reports Expected 9 / Actual 6 for x * 2", () => {
    const bridge = bridgeWith({ callFunction: () => fakeCalls((x) => x * 2) });
    const result = checkFunction(bridge, "code", sqCheck, "", clock);
    expect(result.passed).toBe(false);
    expect(result.cases[0]).toMatchObject({
      label: "sq(3)",
      expected: "9",
      actual: "6",
      passed: false,
    });
    // 0 * 2 == 0, so the hidden edge case still passes.
    expect(result.cases[2]?.passed).toBe(true);
  });

  it("fails a case whose call raised", () => {
    const raw = fakeCalls((x) => x * x);
    raw.calls[1] = {
      ...raw.calls[1]!,
      raised: true,
      actual: undefined,
      actualRepr: "ValueError: bad",
    };
    const result = checkFunction(
      bridgeWith({ callFunction: () => raw }),
      "code",
      sqCheck,
      "",
      clock,
    );
    expect(result.passed).toBe(false);
    expect(result.cases[1]).toMatchObject({ passed: false, actual: "ValueError: bad" });
  });

  it("fails without cases when the code itself has an error", () => {
    const raw: RawFunctionRun = {
      stdout: "",
      stderr: "",
      error: {
        kind: "syntax",
        name: "SyntaxError",
        message: "invalid syntax",
        line: 1,
        traceback: "",
      },
      calls: [],
    };
    const result = checkFunction(
      bridgeWith({ callFunction: () => raw }),
      "code",
      sqCheck,
      "",
      clock,
    );
    expect(result.passed).toBe(false);
    expect(result.cases).toEqual([]);
    expect(result.error).toMatchObject({ kind: "syntax", line: 1 });
  });

  it("never passes a check with no cases", () => {
    const empty: FunctionCheck = { type: "function", name: "sq", cases: [] };
    const result = checkFunction(bridgeWith({}), "code", empty, "", clock);
    expect(result.passed).toBe(false);
  });
});

describe("output check", () => {
  const echo = (stdin: string): RawRun => ({
    stdout: `Hello, ${stdin.trim()}!\n`,
    stderr: "",
    error: null,
  });

  it("runs each case with its own stdin", () => {
    const bridge = bridgeWith({ run: (_code, stdin) => echo(stdin) });
    const result = checkOutput(
      bridge,
      "code",
      {
        type: "output",
        cases: [
          { stdin: "Ana\n", expected: "Hello, Ana!\n" },
          { stdin: "Bo\n", expected: "Hello, Bo!", hidden: true },
        ],
      },
      "",
      clock,
    );
    expect(result.passed).toBe(true);
    expect(result.cases).toHaveLength(2);
  });

  it("uses the lesson stdin for a single expected output", () => {
    const bridge = bridgeWith({ run: (_code, stdin) => echo(stdin) });
    const result = checkOutput(
      bridge,
      "code",
      { type: "output", expected: "Hello, Ana!" },
      "Ana\n",
      clock,
    );
    expect(result.passed).toBe(true);
  });

  it("stops at a syntax error", () => {
    const bridge = bridgeWith({
      run: () => ({
        stdout: "",
        stderr: "",
        error: { kind: "syntax", name: "SyntaxError", message: "x", line: 2, traceback: "" },
      }),
    });
    const result = checkOutput(bridge, "code", { type: "output", expected: "x" }, "", clock);
    expect(result.passed).toBe(false);
    expect(result.cases).toEqual([]);
  });
});

describe("runCode", () => {
  it("drops a null line number from the error", () => {
    const bridge = bridgeWith({
      run: () => ({
        stdout: "",
        stderr: "",
        error: {
          kind: "runtime",
          name: "MemoryError",
          message: "",
          line: null as unknown as number,
          traceback: "",
        },
      }),
    });
    const result = runCode(bridge, "code", "", clock);
    expect(result.error).toBeDefined();
    expect(result.error && "line" in result.error).toBe(false);
  });
});
