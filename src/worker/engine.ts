// Run and check logic used inside the worker. Python itself is reached through
// a small PythonBridge, so this module can be unit-tested without Pyodide.
import type { CheckConfig, FunctionCheck, OutputCase, OutputCheck } from "../content/types";
import { outputsMatch } from "../checks/output";
import { valuesEqual, type EncodedValue } from "../checks/values";
import type { CheckCase, CheckResult, PythonError, RunResult } from "./protocol";

/** Raw result of harness.py `ptr_run`. */
export interface RawRun {
  stdout: string;
  stderr: string;
  error: PythonError | null;
}

/** One call made by harness.py `ptr_call_function`. */
export interface RawCall {
  label: string;
  expectedRepr: string;
  actualRepr: string;
  raised: boolean;
  actual?: EncodedValue;
}

export interface RawFunctionRun extends RawRun {
  calls: RawCall[];
}

export interface PythonBridge {
  run(code: string, stdin: string): RawRun;
  callFunction(code: string, stdin: string, check: FunctionCheck): RawFunctionRun;
}

type Clock = () => number;

function toRunResult(raw: RawRun, durationMs: number): RunResult {
  const result: RunResult = { stdout: raw.stdout, stderr: raw.stderr, durationMs };
  if (raw.error) {
    // Python sends `line: null` when there is no line; the protocol uses an optional field.
    const { line, ...rest } = raw.error;
    result.error = line == null ? rest : { ...rest, line };
  }
  return result;
}

export function runCode(bridge: PythonBridge, code: string, stdin = "", now: Clock): RunResult {
  const start = now();
  const raw = bridge.run(code, stdin);
  return toRunResult(raw, now() - start);
}

export function checkCode(
  bridge: PythonBridge,
  code: string,
  check: CheckConfig,
  stdin = "",
  now: Clock,
): CheckResult {
  return check.type === "function"
    ? checkFunction(bridge, code, check, stdin, now)
    : checkOutput(bridge, code, check, stdin, now);
}

export function checkFunction(
  bridge: PythonBridge,
  code: string,
  check: FunctionCheck,
  stdin: string,
  now: Clock,
): CheckResult {
  const start = now();
  const raw = bridge.callFunction(code, stdin, check);
  const cases: CheckCase[] = raw.calls.map((call, index) => {
    const config = check.cases[index];
    const passed =
      config !== undefined &&
      !call.raised &&
      call.actual !== undefined &&
      valuesEqual(config.expected, call.actual);
    return {
      label: call.label,
      expected: call.expectedRepr,
      actual: call.actualRepr,
      passed,
      hidden: config?.hidden ?? false,
    };
  });
  const base = toRunResult(raw, now() - start);
  return { ...base, cases, passed: !base.error && allPassed(cases, check.cases.length) };
}

function outputCases(check: OutputCheck, lessonStdin: string): OutputCase[] {
  if (check.cases) return check.cases;
  return [{ stdin: lessonStdin, expected: check.expected }];
}

function describeError(error: PythonError): string {
  return `${error.name}: ${error.message}`;
}

export function checkOutput(
  bridge: PythonBridge,
  code: string,
  check: OutputCheck,
  stdin: string,
  now: Clock,
): CheckResult {
  const start = now();
  const configs = outputCases(check, stdin);
  const cases: CheckCase[] = [];
  let first: RawRun | undefined;
  let firstError: PythonError | null = null;

  for (const [index, config] of configs.entries()) {
    const caseStdin = config.stdin ?? stdin;
    const raw = bridge.run(code, caseStdin);
    first ??= raw;
    // A syntax error fails every case the same way: report it once and stop.
    if (raw.error?.kind === "syntax") {
      return { ...toRunResult(raw, now() - start), cases: [], passed: false };
    }
    firstError ??= raw.error;
    const actual = raw.error ? `${raw.stdout}${describeError(raw.error)}` : raw.stdout;
    cases.push({
      label: caseStdin ? `Test ${index + 1} (input: ${caseStdin.trimEnd()})` : `Test ${index + 1}`,
      expected: config.expected,
      actual,
      passed: !raw.error && outputsMatch(config.expected, raw.stdout),
      hidden: config.hidden ?? false,
    });
  }

  const summary = toRunResult(
    { stdout: first?.stdout ?? "", stderr: first?.stderr ?? "", error: firstError },
    now() - start,
  );
  return { ...summary, cases, passed: !summary.error && allPassed(cases, configs.length) };
}

function allPassed(cases: CheckCase[], expectedCount: number): boolean {
  return cases.length === expectedCount && expectedCount > 0 && cases.every((c) => c.passed);
}
