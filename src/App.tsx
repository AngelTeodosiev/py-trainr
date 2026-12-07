import lessonText from "../content/i18n/en/lessons/06-functions/03-return.json";
import lessonData from "../content/lessons/06-functions/03-return.json";
import type { Lesson } from "./content/types";
import { LessonPage } from "./features/lesson/LessonPage";
import { PythonStatus } from "./features/python/PythonStatus";
import { strings } from "./strings";

// Phase 1: a single hard-coded lesson. The lesson engine arrives in Phase 2.
const lesson = lessonData as Lesson;

export function App() {
  return (
    <>
      <header className="app-bar">
        <span className="app-name">{strings.appName}</span>
        <PythonStatus />
      </header>
      <LessonPage lesson={lesson} text={lessonText} />
    </>
  );
}
