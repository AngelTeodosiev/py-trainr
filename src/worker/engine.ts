// Run and check logic used inside the worker (and by the content test in Node). Python itself
// is reached through a small PythonBridge, so this module can be unit-tested without Pyodide.
import type {
  CheckConfig,
  ExpectedType,
  JsonValue,
  OutputCase,
  OutputCheck,
  PythonCheck,
} from "../content/types";
import { outputsMatch } from "../checks/output";
import { valuesEqual, type EncodedValue } from "../checks/values";
import type { CheckCase, CheckResult, PythonError, RunResult } from "./protocol";

/** Raw result of harness.py `ptr_run`. */
export interface RawRun {
  stdout: string;
  stderr: string;
  error: PythonError | null;
}

/** One case reported by harness.py `ptr_check`. */
export interface RawCase {
  label: string;
  expectedRepr: string;
  actualRepr: string;
  raised: boolean;
  hidden: boolean;
  /** Set when the harness decided pass/fail itself (custom asserts, class statements). */
  verdict?: boolean;
  kind?: "assert" | "statement";
  /** Set for value comparisons. */
  expected?: JsonValue;
  expectedType?: ExpectedType;
  actual?: EncodedValue;
}

export interface RawCheckRun extends RawRun {
  cases: RawCase[];
}

export interface PythonBridge {
  run(code: string, stdin: string): RawRun;
  check(code: string, stdin: string, check: PythonCheck): RawCheckRun;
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
  return check.type === "output"
    ? checkOutput(bridge, code, check, stdin, now)
    : checkPython(bridge, code, check, stdin, now);
}

/** Decide one harness case: its own verdict, or a value comparison. */
export function casePassed(raw: RawCase): boolean {
  if (raw.verdict !== undefined) return raw.verdict;
  if (raw.raised || raw.actual === undefined || raw.expected === undefined) return false;
  return valuesEqual(raw.expected, raw.actual, raw.expectedType);
}

/** `function`, `class` and `custom` checks: the harness runs them, we decide pass/fail. */
export function checkPython(
  bridge: PythonBridge,
  code: string,
  check: PythonCheck,
  stdin: string,
  now: Clock,
): CheckResult {
  const start = now();
  const raw = bridge.check(code, stdin, check);
  const cases: CheckCase[] = raw.cases.map((c) => {
    const result: CheckCase = {
      label: c.label,
      expected: c.expectedRepr,
      actual: c.actualRepr,
      passed: casePassed(c),
      hidden: c.hidden,
    };
    if (c.kind) result.kind = c.kind;
    return result;
  });
  const base = toRunResult(raw, now() - start);
  // A function check has exactly one case per configured case; others vary in count.
  const complete = check.type !== "function" || cases.length === check.cases.length;
  return { ...base, cases, passed: !base.error && complete && allPassed(cases) };
}

function outputCases(check: OutputCheck, lessonStdin: string): OutputCase[] {
  if (check.cases) return check.cases;
  return [{ stdin: lessonStdin, expected: check.expected }];
}

function describeError(error: PythonError): string {
  return error.message ? `${error.name}: ${error.message}` : error.name;
}

/** `output` check: run the code once per case with that case's stdin and compare stdout. */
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
    const input = caseStdin.trimEnd();
    cases.push({
      label: input
        ? `Test ${index + 1} (input: ${input.replace(/\n/g, " ⏎ ")})`
        : `Test ${index + 1}`,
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
  return { ...summary, cases, passed: !summary.error && allPassed(cases) };
}

function allPassed(cases: CheckCase[]): boolean {
  return cases.length > 0 && cases.every((c) => c.passed);
}
