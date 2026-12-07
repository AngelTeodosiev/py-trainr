import { describe, expect, it } from "vitest";
import type { FunctionCheck } from "../content/types";
import {
  casePassed,
  checkOutput,
  checkPython,
  runCode,
  type PythonBridge,
  type RawCase,
  type RawCheckRun,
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
    check: () => ({ stdout: "", stderr: "", error: null, cases: [] }),
    ...overrides,
  };
}

/** Simulates the harness calling `fn` for each sq case. */
function fakeCases(fn: (x: number) => number): RawCheckRun {
  return {
    stdout: "",
    stderr: "",
    error: null,
    cases: sqCheck.cases.map((c) => {
      const value = fn(c.args?.[0] as number);
      return {
        label: `sq(${String(c.args?.[0])})`,
        expected: c.expected,
        expectedRepr: String(c.expected),
        actualRepr: String(value),
        raised: false,
        actual: value,
        hidden: c.hidden ?? false,
      };
    }),
  };
}

describe("casePassed", () => {
  const base: RawCase = {
    label: "",
    expectedRepr: "",
    actualRepr: "",
    raised: false,
    hidden: false,
  };

  it("uses the harness verdict when there is one", () => {
    expect(casePassed({ ...base, verdict: true })).toBe(true);
    expect(casePassed({ ...base, verdict: false, expected: 1, actual: 1 })).toBe(false);
  });

  it("compares values, honouring expectedType", () => {
    expect(
      casePassed({ ...base, expected: [1, 2], actual: { $tuple: [1, 2] }, expectedType: "tuple" }),
    ).toBe(true);
    expect(casePassed({ ...base, expected: [1, 2], actual: { $tuple: [1, 2] } })).toBe(false);
  });

  it("fails a case that raised or has no value", () => {
    expect(casePassed({ ...base, raised: true, expected: 1 })).toBe(false);
    expect(casePassed({ ...base, expected: 1 })).toBe(false);
  });
});

describe("function check", () => {
  it("passes when every case returns the expected value", () => {
    const bridge = bridgeWith({ check: () => fakeCases((x) => x * x) });
    const result = checkPython(bridge, "code", sqCheck, "", clock);
    expect(result.passed).toBe(true);
    expect(result.cases.map((c) => c.passed)).toEqual([true, true, true]);
    expect(result.cases[2]?.hidden).toBe(true);
  });

  it("reports Expected 9 / Actual 6 for x * 2", () => {
    const bridge = bridgeWith({ check: () => fakeCases((x) => x * 2) });
    const result = checkPython(bridge, "code", sqCheck, "", clock);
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

  it("fails without cases when the code itself has an error", () => {
    const raw: RawCheckRun = {
      stdout: "",
      stderr: "",
      error: {
        kind: "syntax",
        name: "SyntaxError",
        message: "invalid syntax",
        line: 1,
        traceback: "",
      },
      cases: [],
    };
    const result = checkPython(bridgeWith({ check: () => raw }), "code", sqCheck, "", clock);
    expect(result.passed).toBe(false);
    expect(result.cases).toEqual([]);
    expect(result.error).toMatchObject({ kind: "syntax", line: 1 });
  });

  it("fails when the harness returned fewer cases than configured", () => {
    const raw = fakeCases((x) => x * x);
    raw.cases.pop();
    const result = checkPython(bridgeWith({ check: () => raw }), "code", sqCheck, "", clock);
    expect(result.passed).toBe(false);
  });
});

describe("custom check", () => {
  it("passes on verdicts and keeps the case kind", () => {
    const raw: RawCheckRun = {
      stdout: "",
      stderr: "",
      error: null,
      cases: [
        {
          label: "f(1) == 2",
          expectedRepr: "f(1) == 2",
          actualRepr: "f(1) == 2",
          raised: false,
          hidden: false,
          verdict: true,
          kind: "assert",
        },
      ],
    };
    const result = checkPython(
      bridgeWith({ check: () => raw }),
      "code",
      { type: "custom", test: "assert f(1) == 2" },
      "",
      clock,
    );
    expect(result.passed).toBe(true);
    expect(result.cases[0]?.kind).toBe("assert");
  });

  it("never passes with no cases", () => {
    const result = checkPython(
      bridgeWith({}),
      "code",
      { type: "custom", test: "x = 1" },
      "",
      clock,
    );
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
    // Output cases carry data, not an English label: the UI formats it.
    expect(result.cases[0]).not.toHaveProperty("label");
    expect(result.cases.map((c) => c.input)).toEqual(["Ana", "Bo"]);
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

  it("shows the runtime error as the actual output of a case", () => {
    const bridge = bridgeWith({
      run: () => ({
        stdout: "partial\n",
        stderr: "",
        error: { kind: "runtime", name: "ValueError", message: "bad", line: 1, traceback: "" },
      }),
    });
    const result = checkOutput(bridge, "code", { type: "output", expected: "partial" }, "", clock);
    expect(result.passed).toBe(false);
    expect(result.cases[0]?.actual).toBe("partial\nValueError: bad");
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
