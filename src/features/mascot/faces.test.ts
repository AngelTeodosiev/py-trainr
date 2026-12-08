import { describe, expect, it } from "vitest";
import type { CheckResult, RunResult } from "../../worker/protocol";
import { FACES, outcomeMood, pythonMood } from "./faces";

const run: RunResult = { stdout: "", stderr: "", durationMs: 1 } as RunResult;
const check = (passed: boolean): CheckResult => ({ ...run, passed, cases: [] }) as CheckResult;

describe("robot faces", () => {
  it("has the seven faces from the task", () => {
    expect(FACES).toEqual({
      idle: "{-_-}",
      loading: "{'.'}",
      passed: "{^_^}",
      failed: "{'o'}",
      hint: "{'?'}",
      timeout: "{x_x}",
      offline: "{-.-}",
    });
  });

  it("follows the Python status", () => {
    expect(pythonMood("loading")).toBe("loading");
    expect(pythonMood("restarting")).toBe("loading");
    expect(pythonMood("ready")).toBe("idle");
    expect(pythonMood("failed")).toBe("failed");
  });

  it("follows the result of a run or check", () => {
    expect(outcomeMood({ kind: "idle" })).toBe("idle");
    expect(outcomeMood({ kind: "pending", waitingForPython: false })).toBe("loading");
    expect(outcomeMood({ kind: "error", code: "timeout", message: "" })).toBe("timeout");
    expect(outcomeMood({ kind: "error", code: "code_too_large", message: "" })).toBe("failed");
    expect(outcomeMood({ kind: "result", result: check(true) })).toBe("passed");
    expect(outcomeMood({ kind: "result", result: check(false) })).toBe("failed");
    expect(outcomeMood({ kind: "result", result: run })).toBe("idle");
    const error = { kind: "runtime", name: "NameError", message: "", traceback: "" };
    expect(outcomeMood({ kind: "result", result: { ...run, error } as RunResult })).toBe("failed");
  });
});
