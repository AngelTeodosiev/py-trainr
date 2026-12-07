import { useCallback, useEffect, useId, useRef, useState } from "react";
import { hrefFor, navigate } from "../../app/router";
import { lessonPosition } from "../../content/loader";
import type { Lesson, LessonText } from "../../content/types";
import { moduleTitle, strings } from "../../strings";
import { CodeEditor } from "../editor/CodeEditor";
import { useDebounced } from "../editor/useDebounced";
import {
  afterCheck,
  afterHint,
  afterRun,
  afterSolutionViewed,
  canShowSolution,
  HINT_COUNT,
  hintsUnlocked,
} from "../progress/progress";
import { appStore, useProgressVersion } from "../progress/store";
import { pythonRunner } from "../python/pythonRunner";
import { useRunAction } from "../python/useRunAction";
import { ResultsPanel } from "../results/ResultsPanel";
import { CodeBlock, Markdown } from "./Markdown";

const DRAFT_SAVE_DELAY_MS = 500;

interface Props {
  lesson: Lesson;
  /** Missing only for test fixtures without text. */
  text?: LessonText;
  initialCode: string;
}

export function LessonView({ lesson, text, initialCode }: Props) {
  const id = lesson.id;
  const position = lessonPosition(id);
  useProgressVersion();
  const progress = appStore.getProgress(id);
  const solved = progress.status === "solved";
  const unlocked = hintsUnlocked(progress);

  const code = useRef(initialCode);
  const [editorDoc, setEditorDoc] = useState({ code: initialCode, version: 0 });
  const [stdin, setStdin] = useState(lesson.stdin ?? "");
  const { outcome, busy, execute, reset: resetOutcome } = useRunAction();
  const stdinId = useId();
  const lockedNoteId = useId();

  const draft = useDebounced(
    (value: string) => void appStore.saveDraft(id, value),
    DRAFT_SAVE_DELAY_MS,
  );
  const saveDraft = draft.call;
  const onCodeChange = useCallback(
    (value: string) => {
      code.current = value;
      saveDraft(value);
    },
    [saveDraft],
  );

  async function run() {
    void appStore.updateProgress(id, (p) => afterRun(p, new Date()));
    await execute(() => pythonRunner.run(code.current, stdin, lesson.timeoutMs));
  }

  async function check() {
    // Check always uses the lesson's own stdin (docs/spec.md §4.2), never the field.
    const result = await execute(() =>
      pythonRunner.check(code.current, lesson.check, lesson.stdin ?? "", lesson.timeoutMs),
    );
    // A timeout or another runner error counts as a failed Check.
    await appStore.updateProgress(id, (p) => afterCheck(p, result?.passed ?? false, new Date()));
  }

  function reset() {
    if (!window.confirm(strings.editor.resetConfirm)) return;
    draft.cancel();
    void appStore.clearDraft(id);
    code.current = lesson.starterCode;
    setEditorDoc((doc) => ({ code: lesson.starterCode, version: doc.version + 1 }));
    resetOutcome();
  }

  const showHint = () => void appStore.updateProgress(id, (p) => afterHint(p, new Date()));
  const showSolution = () =>
    void appStore.updateProgress(id, (p) => afterSolutionViewed(p, new Date()));

  // Ctrl/Cmd+Enter goes to the next lesson after a pass, even from inside the editor.
  const nextId = position?.nextId;
  useEffect(() => {
    if (!solved || !nextId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        event.stopPropagation();
        navigate({ name: "lesson", id: nextId });
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [solved, nextId]);

  const hintLabel =
    progress.hintsUsed >= HINT_COUNT
      ? strings.hints.allShown
      : strings.hints.button(progress.hintsUsed + 1, HINT_COUNT);

  return (
    <main className="lesson-page" data-lesson-id={id} data-status={progress.status}>
      <div className="lesson">
        <article className="lesson-text">
          {position && (
            <p className="lesson-position">
              {strings.nav.lessonPosition(
                position.moduleNumber,
                moduleTitle(position.module.titleKey),
                position.numberInModule,
                position.module.lessons.length,
              )}
            </p>
          )}
          <h1>{text?.title ?? strings.lesson.fixtureTitle(id)}</h1>
          {text && (
            <>
              <Markdown text={text.theory} />
              {text.analogy && (
                <section className="analogy">
                  <h2>{strings.lesson.analogyHeading}</h2>
                  <Markdown text={text.analogy} />
                </section>
              )}
              <section>
                <h2>{strings.lesson.exampleHeading}</h2>
                <CodeBlock code={text.example.code} testId="example-code" />
                <Markdown text={text.example.explanation} />
              </section>
              <section className="task">
                <h2>{strings.lesson.taskHeading}</h2>
                <Markdown text={text.task} />
              </section>
            </>
          )}
        </article>

        <section className="workspace" aria-label={strings.editor.label}>
          <CodeEditor
            key={editorDoc.version}
            initialCode={editorDoc.code}
            label={strings.editor.label}
            onChange={onCodeChange}
          />
          <div className="actions">
            <button type="button" onClick={() => void run()} disabled={busy}>
              ▶ {strings.editor.run}
            </button>
            <button type="button" className="primary" onClick={() => void check()} disabled={busy}>
              ✓ {strings.editor.check}
            </button>
            <button type="button" onClick={reset} disabled={busy}>
              ↺ {strings.editor.reset}
            </button>
            {text && (
              <button
                type="button"
                onClick={showHint}
                disabled={!unlocked || progress.hintsUsed >= HINT_COUNT}
                aria-describedby={unlocked ? undefined : lockedNoteId}
              >
                💡 {hintLabel}
              </button>
            )}
          </div>
          {text && !unlocked && (
            <p id={lockedNoteId} className="muted small">
              {strings.hints.locked}
            </p>
          )}
          <label htmlFor={stdinId}>{strings.editor.stdinLabel}</label>
          <textarea
            id={stdinId}
            className="stdin"
            rows={2}
            value={stdin}
            onChange={(event) => setStdin(event.target.value)}
            spellCheck={false}
          />

          {text && unlocked && progress.hintsUsed === 0 && !solved && (
            <p className="message message--info" data-testid="stuck-prompt">
              {strings.hints.stuck}{" "}
              <button type="button" className="link" onClick={showHint}>
                {strings.hints.showHint}
              </button>
            </p>
          )}

          {text &&
            text.hints.slice(0, progress.hintsUsed).map((hint, index) => (
              <section key={index} className="hint" data-testid="hint">
                <h3>{strings.hints.hintHeading(index + 1)}</h3>
                <Markdown text={hint} />
              </section>
            ))}

          {text && canShowSolution(progress) && !progress.solutionViewed && (
            <button type="button" onClick={showSolution} data-testid="show-solution">
              {strings.hints.showSolution}
            </button>
          )}
          {text && progress.solutionViewed && (
            <section className="solution" data-testid="solution">
              <h3>{strings.hints.solutionHeading}</h3>
              <CodeBlock code={lesson.solution} />
              <Markdown text={text.solutionExplanation} />
              <p className="muted small">{strings.hints.solutionNote}</p>
            </section>
          )}

          <ResultsPanel outcome={outcome} />

          {text && solved && (
            <section className="why" data-testid="why-it-matters">
              <h3>{strings.lesson.whyItMattersHeading}</h3>
              <Markdown text={text.whyItMatters} />
            </section>
          )}
        </section>
      </div>

      {position && (
        <nav className="lesson-nav" aria-label={strings.nav.menuTitle}>
          {position.previousId ? (
            <a className="button" href={hrefFor({ name: "lesson", id: position.previousId })}>
              ← {strings.nav.previous}
            </a>
          ) : (
            <span />
          )}
          {position.nextId && (
            <a
              className={solved ? "button primary" : "button"}
              href={hrefFor({ name: "lesson", id: position.nextId })}
              data-testid="next-lesson"
              aria-keyshortcuts={solved ? "Control+Enter Meta+Enter" : undefined}
              title={solved ? strings.nav.nextShortcut : undefined}
            >
              {strings.nav.next} →
            </a>
          )}
        </nav>
      )}
    </main>
  );
}
