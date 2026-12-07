import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { hrefFor, type Route } from "../../app/router";
import { course, moduleTitle } from "../../content/loader";
import { useLanguage } from "../../i18n/LanguageSwitcher";
import { countSolved, type LessonStatus } from "../progress/progress";
import { appStore, useProgressVersion } from "../progress/store";

const STATUS_ICON: Record<LessonStatus, string> = {
  not_started: "○",
  in_progress: "◐",
  solved: "✓",
};

interface Props {
  open: boolean;
  onClose: () => void;
  route: Route;
  titles: Record<string, string>;
}

/** Course menu: modules → lessons with status and progress, plus the scratchpad. */
export function Drawer({ open, onClose, route, titles }: Props) {
  const { t } = useTranslation();
  const lang = useLanguage();
  useProgressVersion();
  const closeButton = useRef<HTMLButtonElement>(null);
  const progress = (id: string) => appStore.getProgress(id);

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  const currentId = route.name === "lesson" ? route.id : undefined;

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <nav className="drawer" aria-label={t("nav.menuTitle")} id="course-drawer">
        <div className="drawer-header">
          <h2>{t("nav.menuTitle")}</h2>
          <button type="button" ref={closeButton} onClick={onClose} aria-label={t("nav.closeMenu")}>
            ✕
          </button>
        </div>
        <ul className="drawer-links">
          <li>
            <a href={hrefFor({ name: "home" })} onClick={onClose}>
              {t("nav.home")}
            </a>
          </li>
          <li>
            <a
              href={hrefFor({ name: "scratchpad" })}
              onClick={onClose}
              aria-current={route.name === "scratchpad" ? "page" : undefined}
            >
              {t("nav.scratchpad")}
            </a>
          </li>
          <li>
            <a
              href={hrefFor({ name: "settings" })}
              onClick={onClose}
              aria-current={route.name === "settings" ? "page" : undefined}
              data-testid="settings-link"
            >
              {t("nav.settings")}
            </a>
          </li>
        </ul>
        {course.modules.map((module, moduleIndex) => {
          const solved = countSolved(module.lessons, progress);
          const title = moduleTitle(module.id, lang);
          return (
            <section key={module.id} className="drawer-module" data-testid="drawer-module">
              <h3>
                <span data-testid="module-title">
                  {t("nav.moduleHeading", { number: moduleIndex + 1, title })}
                </span>{" "}
                <span className="module-progress" data-testid="module-progress">
                  {t("nav.moduleProgress", { solved, total: module.lessons.length })}
                </span>
              </h3>
              <progress value={solved} max={module.lessons.length} aria-label={title} />
              <ol>
                {module.lessons.map((id) => {
                  const status = progress(id).status;
                  return (
                    <li
                      key={id}
                      data-testid="drawer-lesson"
                      data-lesson-id={id}
                      data-status={status}
                    >
                      <a
                        href={hrefFor({ name: "lesson", id })}
                        onClick={onClose}
                        aria-current={id === currentId ? "page" : undefined}
                      >
                        <span className={`status status--${status}`} aria-hidden="true">
                          {STATUS_ICON[status]}
                        </span>{" "}
                        {titles[id] ?? id}{" "}
                        <span className="status-text">({t(`lessonStatus.${status}`)})</span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </nav>
    </>
  );
}
