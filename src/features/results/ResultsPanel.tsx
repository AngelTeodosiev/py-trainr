import { strings } from "../../strings";
import {
  isCheckResult,
  type CheckResult,
  type PythonError,
  type RunResult,
} from "../../worker/protocol";
import type { RunnerErrorCode } from "../../worker/runner";

export type Outcome =
  | { kind: "idle" }
  | { kind: "pending"; waitingForPython: boolean }
  | { kind: "result"; result: RunResult | CheckResult }
  | { kind: "error"; code: RunnerErrorCode | "unknown"; message: string };

const t = strings.results;

function ErrorBox({ error }: { error: PythonError }) {
  const title =
    error.kind === "syntax" ? t.syntaxError(error.line) : t.runtimeError(error.name, error.line);
  return (
    <div className="message message--error" data-testid="python-error" data-kind={error.kind}>
      <p>
        <strong>{title}</strong>
        {error.message ? `: ${error.message}` : ""}
      </p>
      <details>
        <summary>{t.technicalDetails}</summary>
        <pre>{error.traceback}</pre>
      </details>
    </div>
  );
}

function CasesTable({ result }: { result: CheckResult }) {
  if (result.cases.length === 0) return <p>{t.notChecked}</p>;
  const failed = result.cases.filter((c) => !c.passed).length;
  return (
    <section aria-label={t.testsHeading}>
      <p
        className={`message ${result.passed ? "message--success" : "message--error"}`}
        data-testid="check-summary"
      >
        <span aria-hidden="true">{result.passed ? "✓ " : "✗ "}</span>
        {result.passed ? t.allPassed : t.someFailed(failed, result.cases.length)}
      </p>
      <table className="cases">
        <thead>
          <tr>
            <th scope="col">{t.columnTest}</th>
            <th scope="col">{t.columnExpected}</th>
            <th scope="col">{t.columnActual}</th>
            <th scope="col">{t.columnResult}</th>
          </tr>
        </thead>
        <tbody>
          {result.cases.map((c, index) => (
            <tr key={index} data-testid="check-case" data-passed={c.passed}>
              <td>{c.hidden ? t.hiddenTest(index + 1) : <code>{c.label}</code>}</td>
              <td>{c.hidden ? t.hiddenValue : <pre>{c.expected}</pre>}</td>
              <td>{c.hidden ? t.hiddenValue : <pre>{c.actual}</pre>}</td>
              <td className={c.passed ? "pass" : "fail"}>
                <span aria-hidden="true">{c.passed ? "✓ " : "✗ "}</span>
                {c.passed ? t.passed : t.failedCase}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function ResultView({ result }: { result: RunResult | CheckResult }) {
  return (
    <>
      <pre className="stdout" data-testid="stdout">
        {result.stdout || t.noOutput}
      </pre>
      {result.stderr && (
        <>
          <h3>{t.stderr}</h3>
          <pre className="stderr">{result.stderr}</pre>
        </>
      )}
      {result.error && <ErrorBox error={result.error} />}
      {isCheckResult(result) && <CasesTable result={result} />}
      <p className="duration">{t.duration(result.durationMs)}</p>
    </>
  );
}

function errorText(outcome: Extract<Outcome, { kind: "error" }>): string {
  if (outcome.code === "timeout") return t.timeout;
  if (outcome.code === "code_too_large") return t.codeTooLarge;
  return t.failed(outcome.message);
}

export function ResultsPanel({ outcome }: { outcome: Outcome }) {
  return (
    <section className="results" aria-labelledby="results-heading">
      <h2 id="results-heading">{t.heading}</h2>
      <div aria-live="polite" data-testid="results">
        {outcome.kind === "idle" && <p className="muted">{t.empty}</p>}
        {outcome.kind === "pending" && (
          <p className="muted">
            {outcome.waitingForPython ? t.waitingForPython : strings.editor.running}
          </p>
        )}
        {outcome.kind === "error" && (
          <p className="message message--error" data-testid="runner-error" data-code={outcome.code}>
            {errorText(outcome)}
          </p>
        )}
        {outcome.kind === "result" && <ResultView result={outcome.result} />}
      </div>
    </section>
  );
}
