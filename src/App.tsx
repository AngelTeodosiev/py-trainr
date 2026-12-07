import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRoute } from "./app/router";
import { courseLessonIds, loadLessonTitles } from "./content/loader";
import { LessonPage } from "./features/lesson/LessonPage";
import { Drawer } from "./features/navigation/Drawer";
import { HomePage } from "./features/navigation/HomePage";
import { appStore } from "./features/progress/store";
import { NetworkStatus } from "./features/pwa/NetworkStatus";
import { UpdateBanner } from "./features/pwa/UpdateBanner";
import { PythonStatus } from "./features/python/PythonStatus";
import { ScratchpadPage } from "./features/scratchpad/ScratchpadPage";
import { LanguageSwitcher, useLanguage } from "./i18n/LanguageSwitcher";

export function App() {
  const { t } = useTranslation();
  const lang = useLanguage();
  const route = useRoute();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [titles, setTitles] = useState<Record<string, string>>({});
  // Pages render only after stored progress is in memory, so an early Run or Check
  // never overwrites saved progress with an empty record.
  const [progressLoaded, setProgressLoaded] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    void appStore.loadProgress(courseLessonIds).finally(() => setProgressLoaded(true));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadLessonTitles(lang).then((loaded) => {
      if (!cancelled) setTitles(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  return (
    <>
      <header className="app-bar">
        <button
          type="button"
          className="menu-button"
          onClick={() => setDrawerOpen(true)}
          aria-label={t("nav.openMenu")}
          aria-expanded={drawerOpen}
          aria-controls="course-drawer"
          data-testid="open-menu"
        >
          ☰
        </button>
        <a className="app-name" href="#/">
          {t("appName")}
        </a>
        <div className="app-status">
          <PythonStatus />
          <NetworkStatus />
        </div>
        <LanguageSwitcher />
      </header>
      <UpdateBanner />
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
              <p className="message message--error">{t("lesson.notFound")}</p>
            </main>
          )}
        </>
      )}
    </>
  );
}
