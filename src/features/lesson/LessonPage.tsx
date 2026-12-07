import { useCallback, useId, useRef, useState } from "react";
import type { Lesson } from "../../content/types";
import { strings } from "../../strings";
import { RunnerError } from "../../worker/runner";
import type { CheckResult, RunResult } from "../../worker/protocol";
import { CodeEditor } from "../editor/CodeEditor";
import { pythonRunner } from "../python/pythonRunner";
import { ResultsPanel, type Outcome } from "../results/ResultsPanel";
import { InlineCode } from "./InlineCode";

export interface LessonText {
  title: string;
  task: string;
}

interface Props {
  lesson: Lesson;
  text: LessonText;
}

export function LessonPage({ lesson, text }: Props) {
  const code = useRef(lesson.starterCode);
  const [stdin, setStdin] = useState(lesson.stdin ?? "");
  const [outcome, setOutcome] = useState<Outcome>({ kind: "idle" });
  const [busy, setBusy] = useState(false);
  const stdinId = useId();
  const onCodeChange = useCallback((value: string) => {
    code.current = value;
  }, []);

  async function execute(action: () => Promise<RunResult | CheckResult>) {
    setBusy(true);
    setOutcome({ kind: "pending", waitingForPython: pythonRunner.status.status !== "ready" });
    try {
      setOutcome({ kind: "result", result: await action() });
    } catch (error) {
      setOutcome(
        error instanceof RunnerError
          ? { kind: "error", code: error.code, message: error.message }
          : { kind: "error", code: "unknown", message: String(error) },
      );
    } finally {
      setBusy(false);
    }
  }

  const timeoutMs = lesson.timeoutMs;
  const run = () => execute(() => pythonRunner.run(code.current, stdin, timeoutMs));
  // Checks use the lesson's own stdin so the result does not depend on the input field.
  const check = () =>
    execute(() => pythonRunner.check(code.current, lesson.check, lesson.stdin ?? "", timeoutMs));

  return (
    <main className="lesson">
      <section className="lesson-text">
        <h1>{text.title}</h1>
        <h2>{strings.lesson.taskHeading}</h2>
        <p>
          <InlineCode text={text.task} />
        </p>
      </section>

      <section className="workspace">
        <CodeEditor
          initialCode={lesson.starterCode}
          label={strings.editor.label}
          onChange={onCodeChange}
        />
        <div className="actions">
          <button type="button" onClick={run} disabled={busy}>
            ▶ {strings.editor.run}
          </button>
          <button type="button" onClick={check} disabled={busy}>
            ✓ {strings.editor.check}
          </button>
        </div>
        <label htmlFor={stdinId}>{strings.editor.stdinLabel}</label>
        <textarea
          id={stdinId}
          className="stdin"
          rows={3}
          value={stdin}
          onChange={(event) => setStdin(event.target.value)}
          spellCheck={false}
        />
        <ResultsPanel outcome={outcome} />
      </section>
    </main>
  );
}
