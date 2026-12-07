// Typed messages between the UI (main thread) and the Pyodide worker.
// Matches docs/spec.md §5.1. Every message carries `type` and `requestId`.
import type { CheckConfig } from "../content/types";

export type WorkerRequest =
  | { type: "INIT"; requestId: string }
  | { type: "RUN"; requestId: string; code: string; stdin?: string }
  | { type: "CHECK"; requestId: string; code: string; check: CheckConfig; stdin?: string };

export type WorkerResponse =
  | { type: "LOADING"; requestId: string; progress?: number }
  | { type: "READY"; requestId: string }
  | { type: "RESULT"; requestId: string; result: RunResult | CheckResult }
  | { type: "ERROR"; requestId: string; message: string };

export interface PythonError {
  kind: "syntax" | "runtime";
  /** Exception class name, e.g. "SyntaxError" or "ZeroDivisionError". */
  name: string;
  message: string;
  /** 1-based line in the user's code, when known. */
  line?: number;
  traceback: string;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  error?: PythonError;
  durationMs: number;
}

export interface CheckCase {
  /**
   * Code that describes the case, e.g. `sq(3)` or an assert condition: never translated.
   * Missing for output cases, whose label the UI builds from `input` in the selected language.
   */
  label?: string;
  /** stdin of an output case (trailing newlines removed); empty or missing when there is none. */
  input?: string;
  expected: string;
  actual: string;
  passed: boolean;
  hidden: boolean;
  /**
   * Set for custom and class checks: "assert" is one assert of a custom test, "statement" is a
   * line that must run without an error. Empty expected/actual texts are then filled by the UI.
   */
  kind?: "assert" | "statement";
}

export interface CheckResult extends RunResult {
  passed: boolean;
  cases: CheckCase[];
}

export function isCheckResult(result: RunResult | CheckResult): result is CheckResult {
  return "cases" in result;
}
