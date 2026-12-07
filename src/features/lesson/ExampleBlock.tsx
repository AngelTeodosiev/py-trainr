import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { RunResult } from "../../worker/protocol";
import { RunnerError } from "../../worker/runner";
import { pythonRunner } from "../python/pythonRunner";
import { CodeBlock, Markdown } from "./Markdown";

interface Props {
  code: string;
  explanation: string;
  timeoutMs?: number;
}

type ExampleOutput = { kind: "idle" } | { kind: "running" } | { kind: "done"; text: string };

/** Text shown for a finished example run: its output, or Python's error as printed. */
export function exampleOutputText(result: RunResult, noOutput: string): string {
  const parts = [result.stdout, result.stderr, result.error?.traceback ?? ""].filter(Boolean);
  const text = parts.join("\n").replace(/\n+$/, "");
  return text === "" ? noOutput : text;
}

/**
 * The lesson's example: read-only, visibly different from the editor, with "Run example".
 * Running it never touches the learner's code, results or progress.
 */
export function ExampleBlock({ code, explanation, timeoutMs }: Props) {
  const { t } = useTranslation();
  const [output, setOutput] = useState<ExampleOutput>({ kind: "idle" });

  async function runExample() {
    setOutput({ kind: "running" });
    try {
      const result = await pythonRunner.run(code, "", timeoutMs);
      setOutput({ kind: "done", text: exampleOutputText(result, t("results.noOutput")) });
    } catch (error) {
      const text =
        error instanceof RunnerError && error.code === "timeout"
          ? t("results.timeout")
          : t("results.failed", {
              message: error instanceof Error ? error.message : String(error),
            });
      setOutput({ kind: "done", text });
    }
  }

  return (
    <section className="example" data-testid="example">
      <h2>{t("lesson.exampleHeading")}</h2>
      <CodeBlock code={code} testId="example-code" />
      <button
        type="button"
        className="run-example"
        onClick={() => void runExample()}
        disabled={output.kind === "running"}
        data-testid="run-example"
      >
        ▶ {t("lesson.runExample")}
      </button>
      <div aria-live="polite">
        {output.kind === "running" && <p className="muted small">{t("editor.running")}</p>}
        {output.kind === "done" && (
          <figure className="example-output">
            <figcaption className="small muted">{t("lesson.exampleOutput")}</figcaption>
            <pre data-testid="example-output">{output.text}</pre>
          </figure>
        )}
      </div>
      <Markdown text={explanation} />
    </section>
  );
}
