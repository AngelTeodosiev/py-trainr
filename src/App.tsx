import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRoute } from "./app/router";
import { courseLessonIds, loadLessonTitles } from "./content/loader";
import { SettingsPage } from "./features/backup/SettingsPage";
import { Drawer } from "./features/navigation/Drawer";
import { HomePage } from "./features/navigation/HomePage";
import { appStore } from "./features/progress/store";
import { NetworkStatus } from "./features/pwa/NetworkStatus";
import { UpdateBanner } from "./features/pwa/UpdateBanner";
import { PythonStatus } from "./features/python/PythonStatus";
import { ThemeToggle } from "./features/theme/ThemeToggle";
import { LanguageSwitcher, useLanguage } from "./i18n/LanguageSwitcher";

// The lesson page and the scratchpad bring CodeMirror, markdown-it and Shiki. They load on
// first use, so the home page stays small.
const LessonPage = lazy(() =>
  import("./features/lesson/LessonPage").then((module) => ({ default: module.LessonPage })),
);
const ScratchpadPage = lazy(() =>
  import("./features/scratchpad/ScratchpadPage").then((module) => ({
    default: module.ScratchpadPage,
  })),
);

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
          <img
            className="app-logo"
            src={`${import.meta.env.BASE_URL}icons/logo-64.png`}
            alt=""
            width={32}
            height={32}
          />
          <span className="app-name-text">{t("appName")}</span>
        </a>
        <div className="app-status">
          <PythonStatus />
          <NetworkStatus />
        </div>
        <ThemeToggle />
        <LanguageSwitcher />
      </header>
      <UpdateBanner />
      <Drawer open={drawerOpen} onClose={closeDrawer} route={route} titles={titles} />
      {progressLoaded && (
        <Suspense fallback={<p className="page muted">{t("lesson.loading")}</p>}>
          {route.name === "home" && (
            <HomePage titles={titles} onOpenCourse={() => setDrawerOpen(true)} />
          )}
          {route.name === "lesson" && <LessonPage key={route.id} id={route.id} />}
          {route.name === "scratchpad" && <ScratchpadPage />}
          {route.name === "settings" && <SettingsPage />}
          {route.name === "notFound" && (
            <main className="page">
              <p className="message message--error">{t("lesson.notFound")}</p>
            </main>
          )}
        </Suspense>
      )}
    </>
  );
}
