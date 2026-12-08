import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { hrefFor, navigate } from "../../app/router";
import { lessonPosition, moduleTitle } from "../../content/loader";
import type { Lesson, LessonText } from "../../content/types";
import { useLanguage } from "../../i18n/LanguageSwitcher";
import { useKeyboardInset, useMediaQuery, MOBILE_QUERY } from "../../app/viewport";
import { CodeEditor, type EditorHandle } from "../editor/CodeEditor";
import { KeyHelperBar } from "../editor/KeyHelperBar";
import { RobotFace } from "../mascot/RobotFace";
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
import { ExampleBlock } from "./ExampleBlock";
import { CodeBlock, Markdown } from "./Markdown";
import { callsInput } from "./stdinField";

const DRAFT_SAVE_DELAY_MS = 500;

const TABS = ["lesson", "code", "result"] as const;
type Tab = (typeof TABS)[number];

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
  const [usesInput, setUsesInput] = useState(() => callsInput(initialCode));
  const stdinVisible = Boolean(lesson.stdin) || usesInput;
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
      setUsesInput(callsInput(value));
      saveDraft(value);
    },
    [saveDraft],
  );

  // Phone layout: Lesson | Code | Result tabs (docs/ux.md §6).
  const mobile = useMediaQuery(MOBILE_QUERY);
  const [tab, setTabState] = useState<Tab>("lesson");
  const [newResult, setNewResult] = useState(false);
  const [editorFocused, setEditorFocused] = useState(false);
  const editorHandle = useRef<EditorHandle>(null);
  const keyboardInset = useKeyboardInset();
  const tabIds = useId();
  const setTab = (name: Tab) => {
    setTabState(name);
    if (name === "result") setNewResult(false);
  };
  // Arrow keys, Home and End move between the tabs; only the selected one is in the Tab order.
  const onTabKeyDown = (event: React.KeyboardEvent) => {
    const index = TABS.indexOf(tab);
    const target = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: TABS.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = TABS[(target + TABS.length) % TABS.length]!;
    setTab(next);
    document.getElementById(`${tabIds}-${next}`)?.focus();
  };
  const panelProps = (name: Tab) =>
    mobile
      ? {
          role: "tabpanel",
          id: `${tabIds}-${name}-panel`,
          "aria-labelledby": `${tabIds}-${name}`,
          tabIndex: 0,
        }
      : {};

  async function run() {
    void appStore.updateProgress(id, (p) => afterRun(p, new Date()));
    await execute(() => pythonRunner.run(code.current, stdin, lesson.timeoutMs));
    setNewResult(true);
  }

  async function check() {
    // Check always uses the lesson's own stdin (docs/spec.md §4.2), never the field.
    const result = await execute(() =>
      pythonRunner.check(code.current, lesson.check, lesson.stdin ?? "", lesson.timeoutMs),
    );
    setNewResult(true);
    // A timeout or another runner error counts as a failed Check.
    await appStore.updateProgress(id, (p) => afterCheck(p, result?.passed ?? false, new Date()));
  }

  function reset() {
    if (!window.confirm(t("editor.resetConfirm"))) return;
    draft.cancel();
    void appStore.clearDraft(id);
    code.current = lesson.starterCode;
    setUsesInput(callsInput(lesson.starterCode));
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

  const task = (where: "lesson" | "workspace") =>
    text && (
      <section className={`task task--${where}`} data-testid={`task-${where}`}>
        <h2>{t("lesson.taskHeading")}</h2>
        <Markdown text={text.task} />
        {where === "lesson" && (
          <button type="button" className="primary" onClick={() => setTab("code")}>
            {t("lesson.goToCode")} →
          </button>
        )}
      </section>
    );

  const runButtons = (
    <>
      <button
        type="button"
        className="run"
        onClick={() => void run()}
        disabled={busy}
        data-testid="run"
      >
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
    </>
  );

  // On a phone only the selected tab is shown; the others stay mounted, so nothing is lost.
  const hiddenOnMobile = (panel: Tab) => (mobile && tab !== panel ? true : undefined);

  return (
    <main
      className={mobile ? "lesson-page lesson-page--mobile" : "lesson-page"}
      data-lesson-id={id}
      data-status={progress.status}
    >
      {mobile && (
        <div className="lesson-tabs" role="tablist" aria-label={t("lesson.tabsLabel")}>
          {TABS.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              id={`${tabIds}-${name}`}
              aria-selected={tab === name}
              aria-controls={`${tabIds}-${name}-panel`}
              tabIndex={tab === name ? 0 : -1}
              onClick={() => setTab(name)}
              onKeyDown={onTabKeyDown}
              data-testid={`tab-${name}`}
            >
              {t(`lesson.tab.${name}`)}
              {name === "result" && newResult && tab !== "result" && (
                <span className="tab-dot" data-testid="result-dot">
                  <span className="sr-only">{t("lesson.newResult")}</span>
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      <div className="lesson">
        {/* The tab panel is a div: ARIA in HTML does not allow role="tabpanel" on <article>. */}
        <div className="lesson-panel" {...panelProps("lesson")} hidden={hiddenOnMobile("lesson")}>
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
                <ExampleBlock
                  code={text.example.code}
                  explanation={text.example.explanation}
                  timeoutMs={lesson.timeoutMs}
                />
                {mobile && task("lesson")}
              </>
            )}
          </article>
        </div>

        <div className="workspace">
          <section
            className="workspace-code"
            aria-label={mobile ? undefined : t("editor.label")}
            {...panelProps("code")}
            hidden={hiddenOnMobile("code")}
          >
            {!mobile && task("workspace")}
            <CodeEditor
              key={editorDoc.version}
              initialCode={editorDoc.code}
              label={t("editor.label")}
              onChange={onCodeChange}
              onFocusChange={setEditorFocused}
              handle={editorHandle}
            />
            <div className="actions">
              {!mobile && runButtons}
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
            {stdinVisible && (
              <>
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
              </>
            )}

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
                  <h3>
                    <RobotFace mood="hint" /> {t("hints.hintHeading", { number: index + 1 })}
                  </h3>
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
          </section>

          <section
            className="workspace-result"
            {...panelProps("result")}
            hidden={hiddenOnMobile("result")}
          >
            <ResultsPanel outcome={outcome} assertMessages={text?.assertMessages} />

            {text && solved && (
              <section className="why" data-testid="why-it-matters">
                <h3>{t("lesson.whyItMattersHeading")}</h3>
                <Markdown text={text.whyItMatters} />
              </section>
            )}
          </section>
        </div>
      </div>

      {mobile && (
        <div className="mobile-dock" style={{ bottom: keyboardInset }}>
          {editorFocused && tab === "code" && <KeyHelperBar editor={editorHandle} />}
          <div className="mobile-actions">{runButtons}</div>
        </div>
      )}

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
