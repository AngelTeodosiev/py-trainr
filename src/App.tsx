import { useCallback, useEffect, useState } from "react";
import { useRoute } from "./app/router";
import { courseLessonIds, loadLessonTitles } from "./content/loader";
import { LessonPage } from "./features/lesson/LessonPage";
import { Drawer } from "./features/navigation/Drawer";
import { HomePage } from "./features/navigation/HomePage";
import { appStore } from "./features/progress/store";
import { PythonStatus } from "./features/python/PythonStatus";
import { ScratchpadPage } from "./features/scratchpad/ScratchpadPage";
import { strings } from "./strings";

export function App() {
  const route = useRoute();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [titles, setTitles] = useState<Record<string, string>>({});
  // Pages render only after stored progress is in memory, so an early Run or Check
  // never overwrites saved progress with an empty record.
  const [progressLoaded, setProgressLoaded] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    void loadLessonTitles().then(setTitles);
    void appStore.loadProgress(courseLessonIds).finally(() => setProgressLoaded(true));
  }, []);

  return (
    <>
      <header className="app-bar">
        <button
          type="button"
          className="menu-button"
          onClick={() => setDrawerOpen(true)}
          aria-label={strings.nav.openMenu}
          aria-expanded={drawerOpen}
          aria-controls="course-drawer"
        >
          ☰
        </button>
        <a className="app-name" href="#/">
          {strings.appName}
        </a>
        <PythonStatus />
      </header>
      <Drawer open={drawerOpen} onClose={closeDrawer} route={route} titles={titles} />
      {progressLoaded && (
        <>
          {route.name === "home" && (
            <HomePage titles={titles} onOpenCourse={() => setDrawerOpen(true)} />
          )}
          {route.name === "lesson" && <LessonPage key={route.id} id={route.id} />}
          {route.name === "scratchpad" && <ScratchpadPage />}
          {route.name === "notFound" && (
            <main className="page">
              <p className="message message--error">{strings.lesson.notFound}</p>
            </main>
          )}
        </>
      )}
    </>
  );
}
