import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { i18n } from "../../i18n/i18n";
import {
  isCheckResult,
  type CheckCase,
  type CheckResult,
  type PythonError,
  type RunResult,
} from "../../worker/protocol";
import type { RunnerErrorCode } from "../../worker/runner";
import { InlineCode } from "../lesson/InlineCode";
import { outcomeMood } from "../mascot/faces";
import { RobotFace } from "../mascot/RobotFace";

export type Outcome =
  | { kind: "idle" }
  | { kind: "pending"; waitingForPython: boolean }
  | { kind: "result"; result: RunResult | CheckResult }
  | { kind: "error"; code: RunnerErrorCode | "unknown"; message: string };

// Results are kept as data and translated while rendering, so switching the language
// re-labels the panel without running the code again.

/** Plain-language explanation for common errors in the current language, if we have one. */
export function explainError(name: string): string | undefined {
  const key = `errors.${name}`;
  return i18n.exists(key) ? i18n.t(key) : undefined;
}

function ErrorBox({ error }: { error: PythonError }) {
  const { t, i18n: instance } = useTranslation();
  const title =
    error.kind === "syntax"
      ? error.line
        ? t("results.syntaxErrorOnLine", { line: error.line })
        : t("results.syntaxError")
      : error.line
        ? t("results.runtimeErrorOnLine", { line: error.line, name: error.name })
        : t("results.runtimeError", { name: error.name });
  const explanation = explainError(error.name);
  return (
    <div className="message message--error" data-testid="python-error" data-kind={error.kind}>
      <p>
        {/* Python's own message stays in English, exactly as Python prints it. */}
        <strong>{title}</strong>
        {error.message ? `: ${error.message}` : ""}
      </p>
      {explanation && (
        <p className="explanation" data-testid="error-explanation">
          <InlineCode text={explanation} />
        </p>
      )}
      <details>
        <summary>{t("results.technicalDetails")}</summary>
        {instance.language !== "en" && (
          <p className="muted small" data-testid="python-messages-note">
            {t("results.pythonMessagesNote")}
          </p>
        )}
        <pre>{error.traceback}</pre>
      </details>
    </div>
  );
}

type AssertMessages = Record<string, string> | undefined;

/** Custom asserts and class statements leave some texts for the UI to fill. */
function caseTexts(
  c: CheckCase,
  t: TFunction,
  messages: AssertMessages,
): { expected: string; actual: string } {
  if (c.kind === "assert") {
    // A `msg.*` assert message is a key into the lesson text; without a text the key is shown.
    const translate = (value: string) => messages?.[value] ?? value;
    return {
      expected: translate(c.expected),
      // A passed assert reports its message as the actual value too.
      actual: c.passed ? translate(c.actual) : c.actual || t("results.assertNotMet"),
    };
  }
  if (c.kind === "statement") {
    return {
      expected: t("results.runsWithoutError"),
      actual: c.passed ? t("results.ranWithoutError") : c.actual,
    };
  }
  return { expected: c.expected, actual: c.actual };
}

/** Code labels (`sq(3)`) stay as they are; output cases are labelled in the current language. */
function CaseLabel({ c, number }: { c: CheckCase; number: number }) {
  const { t } = useTranslation();
  if (c.hidden) return <>{t("results.hiddenTest", { number })}</>;
  if (c.label !== undefined) return <code>{c.label}</code>;
  return (
    <>
      {c.input
        ? t("results.testLabelWithInput", { number, input: c.input.replace(/\n/g, " ⏎ ") })
        : t("results.testLabel", { number })}
    </>
  );
}

function CasesTable({ result, messages }: { result: CheckResult; messages: AssertMessages }) {
  const { t } = useTranslation();
  if (result.cases.length === 0) return <p>{t("results.notChecked")}</p>;
  const failed = result.cases.filter((c) => !c.passed).length;
  return (
    <section aria-label={t("results.testsHeading")}>
      <p
        className={`message ${result.passed ? "message--success" : "message--error"}`}
        data-testid="check-summary"
        data-passed={result.passed}
      >
        <span aria-hidden="true">{result.passed ? "✓ " : "✗ "}</span>
        {result.passed
          ? t("results.allPassed")
          : t("results.someFailed", { count: failed, total: result.cases.length })}
      </p>
      <div className="table-scroll">
        <table className="cases">
          <thead>
            <tr>
              <th scope="col">{t("results.columnTest")}</th>
              <th scope="col">{t("results.columnExpected")}</th>
              <th scope="col">{t("results.columnActual")}</th>
              <th scope="col">{t("results.columnResult")}</th>
            </tr>
          </thead>
          <tbody>
            {result.cases.map((c, index) => {
              const texts = caseTexts(c, t, messages);
              return (
                <tr key={index} data-testid="check-case" data-passed={c.passed}>
                  <td data-testid="case-label">
                    <CaseLabel c={c} number={index + 1} />
                  </td>
                  <td>{c.hidden ? t("results.hiddenValue") : <pre>{texts.expected}</pre>}</td>
                  <td>{c.hidden ? t("results.hiddenValue") : <pre>{texts.actual}</pre>}</td>
                  <td className={c.passed ? "pass" : "fail"}>
                    <span aria-hidden="true">{c.passed ? "✓ " : "✗ "}</span>
                    {c.passed ? t("results.passed") : t("results.failedCase")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ResultView({
  result,
  messages,
}: {
  result: RunResult | CheckResult;
  messages: AssertMessages;
}) {
  const { t } = useTranslation();
  return (
    <>
      <pre className="stdout" data-testid="stdout">
        {result.stdout || t("results.noOutput")}
      </pre>
      {result.stderr && (
        <>
          <h3>{t("results.stderr")}</h3>
          <pre className="stderr">{result.stderr}</pre>
        </>
      )}
      {result.error && <ErrorBox error={result.error} />}
      {isCheckResult(result) && <CasesTable result={result} messages={messages} />}
      <p className="duration">{t("results.duration", { ms: Math.round(result.durationMs) })}</p>
    </>
  );
}

function errorText(outcome: Extract<Outcome, { kind: "error" }>, t: TFunction): string {
  if (outcome.code === "timeout") return t("results.timeout");
  if (outcome.code === "code_too_large") return t("results.codeTooLarge");
  return t("results.failed", { message: outcome.message });
}

export function ResultsPanel({
  outcome,
  assertMessages,
}: {
  outcome: Outcome;
  assertMessages?: Record<string, string>;
}) {
  const { t } = useTranslation();
  return (
    <section className="results" aria-labelledby="results-heading">
      <h2 id="results-heading">
        <RobotFace mood={outcomeMood(outcome)} /> {t("results.heading")}
      </h2>
      <div aria-live="polite" data-testid="results">
        {outcome.kind === "idle" && <p className="muted">{t("results.empty")}</p>}
        {outcome.kind === "pending" && (
          <p className="muted">
            {outcome.waitingForPython ? t("results.waitingForPython") : t("editor.running")}
          </p>
        )}
        {outcome.kind === "error" && (
          <p className="message message--error" data-testid="runner-error" data-code={outcome.code}>
            {errorText(outcome, t)}
          </p>
        )}
        {outcome.kind === "result" && (
          <ResultView result={outcome.result} messages={assertMessages} />
        )}
      </div>
    </section>
  );
}
