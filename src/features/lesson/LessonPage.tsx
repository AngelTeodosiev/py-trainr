import { useEffect, useState } from "react";
import { loadLesson, loadLessonText, lessonPosition } from "../../content/loader";
import type { Lesson, LessonText } from "../../content/types";
import { strings } from "../../strings";
import { appStore } from "../progress/store";
import { LessonView } from "./LessonView";

type State =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "ready"; lesson: Lesson; text?: LessonText; initialCode: string };

/** Loads a lesson, its text and the saved draft, then shows it. Mount with key={id}. */
export function LessonPage({ id }: { id: string }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [lesson, text, draft] = await Promise.all([
        loadLesson(id),
        loadLessonText(id),
        appStore.getDraft(id),
        // Course lessons are loaded at start-up; fixtures are not in the course.
        lessonPosition(id) ? undefined : appStore.loadProgress([id]),
      ]);
      if (cancelled) return;
      if (!lesson) {
        setState({ status: "missing" });
        return;
      }
      setState({ status: "ready", lesson, text, initialCode: draft ?? lesson.starterCode });
      if (lessonPosition(id)) void appStore.setLastLessonId(id);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state.status === "loading") {
    return (
      <main className="page">
        <p className="muted">{strings.lesson.loading}</p>
      </main>
    );
  }
  if (state.status === "missing") {
    return (
      <main className="page">
        <p className="message message--error">{strings.lesson.notFound}</p>
      </main>
    );
  }
  return <LessonView lesson={state.lesson} text={state.text} initialCode={state.initialCode} />;
}
