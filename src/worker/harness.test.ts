// Harness + engine together in real Python (Pyodide in Node): every check type, including what
// the learner sees when a case fails.
import { loadPyodide } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import type { CheckConfig } from "../content/types";
import { createBridge, type PyodideLike } from "./bridge";
import { checkCode, runCode, type PythonBridge } from "./engine";

let bridge: PythonBridge;
const clock = () => 0;
const check = (code: string, config: CheckConfig, stdin = "") =>
  checkCode(bridge, code, config, stdin, clock);

beforeAll(async () => {
  bridge = createBridge((await loadPyodide()) as unknown as PyodideLike);
}, 120_000);

describe("run", () => {
  it("captures stdout and feeds stdin", () => {
    const result = runCode(bridge, 'name = input()\nprint("Hello, " + name)', "Ana\n", clock);
    expect(result.stdout).toBe("Hello, Ana\n");
    expect(result.error).toBeUndefined();
  });

  it("reports syntax errors with a line and runtime errors with the user's line", () => {
    expect(runCode(bridge, "x = 1\nprint(", "", clock).error).toMatchObject({
      kind: "syntax",
      line: 2,
    });
    const runtime = runCode(bridge, "x = 1\ny = x / 0", "", clock).error;
    expect(runtime).toMatchObject({ kind: "runtime", name: "ZeroDivisionError", line: 2 });
    expect(runtime?.traceback).not.toContain("harness");
  });

  it("starts every run with a fresh namespace", () => {
    runCode(bridge, "secret = 1", "", clock);
    expect(runCode(bridge, "print(secret)", "", clock).error?.name).toBe("NameError");
  });

  it("truncates very long output", () => {
    const result = runCode(bridge, 'print("x" * 100000)', "", clock);
    expect(result.stdout.length).toBeLessThan(70_000);
    expect(result.stdout).toContain("Output truncated");
  });
});

describe("output check", () => {
  const config: CheckConfig = {
    type: "output",
    cases: [
      { stdin: "Ana\n", expected: "Hello, Ana!" },
      { stdin: "Bo\n", expected: "Hello, Bo!", hidden: true },
    ],
  };

  it("passes every case with its own stdin", () => {
    expect(check('print("Hello, " + input() + "!")', config).passed).toBe(true);
  });

  it("shows the actual output of a failing case", () => {
    const result = check('print("Hello, Ana!")', config);
    expect(result.passed).toBe(false);
    expect(result.cases[1]).toMatchObject({ passed: false, actual: "Hello, Ana!\n", hidden: true });
  });
});

describe("function check", () => {
  const config: CheckConfig = {
    type: "function",
    name: "sq",
    cases: [{ args: [3], expected: 9 }],
  };

  it("shows Expected and Actual as Python reprs", () => {
    const result = check("def sq(x):\n    return x * 2", config);
    expect(result.cases[0]).toMatchObject({
      label: "sq(3)",
      expected: "9",
      actual: "6",
      passed: false,
    });
  });

  it("explains a missing function", () => {
    const result = check("def square(x):\n    return x * x", config);
    expect(result.cases[0]?.actual).toBe("NameError: name 'sq' is not defined");
  });

  it("shows the exception a call raised", () => {
    const result = check("def sq(x):\n    return x / 0", config);
    expect(result.cases[0]?.actual).toBe("ZeroDivisionError: division by zero");
  });

  it("requires a tuple when expectedType is tuple", () => {
    const tuple: CheckConfig = {
      type: "function",
      name: "pair",
      cases: [{ expected: [1, 2], expectedType: "tuple" }],
    };
    expect(check("def pair():\n    return 1, 2", tuple).passed).toBe(true);
    const asList = check("def pair():\n    return [1, 2]", tuple);
    expect(asList.passed).toBe(false);
    expect(asList.cases[0]).toMatchObject({ expected: "(1, 2)", actual: "[1, 2]" });
  });

  it("compares sets without order and accepts frozenset", () => {
    const set: CheckConfig = {
      type: "function",
      name: "letters",
      cases: [{ expected: ["a", "b"], expectedType: "set" }],
    };
    expect(check("def letters():\n    return {'b', 'a'}", set).passed).toBe(true);
    expect(check("def letters():\n    return frozenset('ab')", set).passed).toBe(true);
    expect(check("def letters():\n    return ['a', 'b']", set).passed).toBe(false);
    expect(check("def letters():\n    return {'a'}", set).passed).toBe(false);
  });

  it("never matches a tuple to a plain list expectation", () => {
    const plain: CheckConfig = { type: "function", name: "f", cases: [{ expected: [1, 2] }] };
    expect(check("def f():\n    return (1, 2)", plain).passed).toBe(false);
  });
});

describe("class check", () => {
  const config: CheckConfig = {
    type: "class",
    name: "Counter",
    cases: [
      {
        init: { args: [5] },
        steps: [{ call: "increment" }, { attr: "value", expected: 6 }],
      },
    ],
  };
  const good =
    "class Counter:\n    def __init__(self, start):\n        self.value = start\n    def increment(self):\n        self.value += 1\n";

  it("passes and labels the steps", () => {
    const result = check(good, config);
    expect(result.passed).toBe(true);
    expect(result.cases[0]?.label).toBe("obj = Counter(5); obj.increment(); obj.value");
  });

  it("shows Expected / Actual for a wrong attribute", () => {
    const result = check(good.replace("+= 1", "+= 2"), config);
    expect(result.cases[0]).toMatchObject({ expected: "6", actual: "7", passed: false });
  });

  it("reports a method that raises as a failed statement", () => {
    const result = check(good.replace("self.value += 1", "self.missing += 1"), config);
    expect(result.cases[0]).toMatchObject({ kind: "statement", passed: false });
    expect(result.cases[0]?.actual).toContain("AttributeError");
  });

  it("reports a missing class and a failing constructor", () => {
    expect(check("x = 1", config).cases[0]?.actual).toBe(
      "NameError: name 'Counter' is not defined",
    );
    const noInit = check("class Counter:\n    pass", config);
    expect(noInit.cases[0]).toMatchObject({ label: "obj = Counter(5)", passed: false });
    expect(noInit.cases[0]?.actual).toContain("TypeError");
  });
});

describe("custom check", () => {
  const config: CheckConfig = {
    type: "custom",
    test: [
      "values = [is_even(n) for n in [4, 7]]",
      "assert values == [True, False], 'is_even should work for 4 and 7'",
      "assert is_even(0) is True",
    ].join("\n"),
  };

  it("runs setup lines in order so later asserts can use them", () => {
    const result = check("def is_even(n):\n    return n % 2 == 0", config);
    expect(result.passed).toBe(true);
    expect(result.cases).toHaveLength(2);
  });

  it("reports every failing assert with its message, not just the first", () => {
    const result = check("def is_even(n):\n    return n % 2", config);
    expect(result.passed).toBe(false);
    expect(result.cases).toHaveLength(2);
    expect(result.cases[0]).toMatchObject({
      kind: "assert",
      expected: "is_even should work for 4 and 7",
      passed: false,
    });
    // An assert without a message shows its condition.
    expect(result.cases[1]).toMatchObject({ expected: "is_even(0) is True", passed: false });
  });

  it("reports a setup line that raises", () => {
    const result = check("x = 1", config);
    expect(result.cases[0]).toMatchObject({ kind: "statement", passed: false });
    expect(result.cases[0]?.actual).toContain("NameError");
  });
});
