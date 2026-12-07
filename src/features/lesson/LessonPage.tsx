import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { loadLesson, loadLessonText, lessonPosition } from "../../content/loader";
import type { Lesson, LessonText } from "../../content/types";
import { useLanguage } from "../../i18n/LanguageSwitcher";
import { appStore } from "../progress/store";
import { LessonView } from "./LessonView";

type State =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "ready"; lesson: Lesson; initialCode: string };

/** The text is loaded per language, so a switch replaces it without touching the lesson. */
interface TextState {
  lang: string;
  text?: LessonText;
}

/** Loads a lesson, its text and the saved draft, then shows it. Mount with key={id}. */
export function LessonPage({ id }: { id: string }) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const [state, setState] = useState<State>({ status: "loading" });
  const [text, setText] = useState<TextState | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [lesson, draft] = await Promise.all([
        loadLesson(id),
        appStore.getDraft(id),
        // Course lessons are loaded at start-up; fixtures are not in the course.
        lessonPosition(id) ? undefined : appStore.loadProgress([id]),
      ]);
      if (cancelled) return;
      if (!lesson) {
        setState({ status: "missing" });
        return;
      }
      setState({ status: "ready", lesson, initialCode: draft ?? lesson.starterCode });
      if (lessonPosition(id)) void appStore.setLastLessonId(id);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    void loadLessonText(id, lang).then((loaded) => {
      if (!cancelled) setText({ lang, text: loaded });
    });
    return () => {
      cancelled = true;
    };
  }, [id, lang]);

  if (state.status === "missing") {
    return (
      <main className="page">
        <p className="message message--error">{t("lesson.notFound")}</p>
      </main>
    );
  }
  // Until the first text arrives; after a switch the old text stays until the new one is in.
  if (state.status === "loading" || text === null) {
    return (
      <main className="page">
        <p className="muted">{t("lesson.loading")}</p>
      </main>
    );
  }
  return <LessonView lesson={state.lesson} text={text.text} initialCode={state.initialCode} />;
}
