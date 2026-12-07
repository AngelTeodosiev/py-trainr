import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { hrefFor, navigate } from "../../app/router";
import { lessonPosition, moduleTitle } from "../../content/loader";
import type { Lesson, LessonText } from "../../content/types";
import { useLanguage } from "../../i18n/LanguageSwitcher";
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
  const { t } = useTranslation();
  const lang = useLanguage();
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
    if (!window.confirm(t("editor.resetConfirm"))) return;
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
      ? t("hints.allShown")
      : t("hints.button", { next: progress.hintsUsed + 1, total: HINT_COUNT });

  return (
    <main className="lesson-page" data-lesson-id={id} data-status={progress.status}>
      <div className="lesson">
        <article className="lesson-text">
          {position && (
            <p className="lesson-position" data-testid="lesson-position">
              {t("nav.lessonPosition", {
                module: position.moduleNumber,
                moduleTitle: moduleTitle(position.module.id, lang),
                lesson: position.numberInModule,
                total: position.module.lessons.length,
              })}
            </p>
          )}
          <h1 data-testid="lesson-title">{text?.title ?? t("lesson.fixtureTitle", { id })}</h1>
          {text && (
            <>
              <Markdown text={text.theory} />
              {text.analogy && (
                <section className="analogy">
                  <h2>{t("lesson.analogyHeading")}</h2>
                  <Markdown text={text.analogy} />
                </section>
              )}
              <section>
                <h2>{t("lesson.exampleHeading")}</h2>
                <CodeBlock code={text.example.code} testId="example-code" />
                <Markdown text={text.example.explanation} />
              </section>
              <section className="task">
                <h2>{t("lesson.taskHeading")}</h2>
                <Markdown text={text.task} />
              </section>
            </>
          )}
        </article>

        <section className="workspace" aria-label={t("editor.label")}>
          <CodeEditor
            key={editorDoc.version}
            initialCode={editorDoc.code}
            label={t("editor.label")}
            onChange={onCodeChange}
          />
          <div className="actions">
            <button type="button" onClick={() => void run()} disabled={busy} data-testid="run">
              ▶ {t("editor.run")}
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => void check()}
              disabled={busy}
              data-testid="check"
            >
              ✓ {t("editor.check")}
            </button>
            <button type="button" onClick={reset} disabled={busy} data-testid="reset">
              ↺ {t("editor.reset")}
            </button>
            {text && (
              <button
                type="button"
                onClick={showHint}
                disabled={!unlocked || progress.hintsUsed >= HINT_COUNT}
                aria-describedby={unlocked ? undefined : lockedNoteId}
                data-testid="hint-button"
              >
                💡 {hintLabel}
              </button>
            )}
          </div>
          {text && !unlocked && (
            <p id={lockedNoteId} className="muted small">
              {t("hints.locked")}
            </p>
          )}
          <label htmlFor={stdinId}>{t("editor.stdinLabel")}</label>
          <textarea
            id={stdinId}
            className="stdin"
            rows={2}
            value={stdin}
            onChange={(event) => setStdin(event.target.value)}
            spellCheck={false}
            data-testid="stdin"
          />

          {text && unlocked && progress.hintsUsed === 0 && !solved && (
            <p className="message message--info" data-testid="stuck-prompt">
              {t("hints.stuck")}{" "}
              <button type="button" className="link" onClick={showHint}>
                {t("hints.showHint")}
              </button>
            </p>
          )}

          {text &&
            text.hints.slice(0, progress.hintsUsed).map((hint, index) => (
              <section key={index} className="hint" data-testid="hint">
                <h3>{t("hints.hintHeading", { number: index + 1 })}</h3>
                <Markdown text={hint} />
              </section>
            ))}

          {text && canShowSolution(progress) && !progress.solutionViewed && (
            <button type="button" onClick={showSolution} data-testid="show-solution">
              {t("hints.showSolution")}
            </button>
          )}
          {text && progress.solutionViewed && (
            <section className="solution" data-testid="solution">
              <h3>{t("hints.solutionHeading")}</h3>
              <CodeBlock code={lesson.solution} />
              <Markdown text={text.solutionExplanation} />
              <p className="muted small">{t("hints.solutionNote")}</p>
            </section>
          )}

          <ResultsPanel outcome={outcome} />

          {text && solved && (
            <section className="why" data-testid="why-it-matters">
              <h3>{t("lesson.whyItMattersHeading")}</h3>
              <Markdown text={text.whyItMatters} />
            </section>
          )}
        </section>
      </div>

      {position && (
        <nav className="lesson-nav" aria-label={t("nav.lessonNav")}>
          {position.previousId ? (
            <a
              className="button"
              href={hrefFor({ name: "lesson", id: position.previousId })}
              data-testid="previous-lesson"
            >
              ← {t("nav.previous")}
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
              title={solved ? t("nav.nextShortcut") : undefined}
            >
              {t("nav.next")} →
            </a>
          )}
        </nav>
      )}
    </main>
  );
}
