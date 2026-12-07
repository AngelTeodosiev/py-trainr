import { useEffect, useRef } from "react";
import { hrefFor, type Route } from "../../app/router";
import { course } from "../../content/loader";
import { moduleTitle, strings } from "../../strings";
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
      <nav className="drawer" aria-label={strings.nav.menuTitle} id="course-drawer">
        <div className="drawer-header">
          <h2>{strings.nav.menuTitle}</h2>
          <button
            type="button"
            ref={closeButton}
            onClick={onClose}
            aria-label={strings.nav.closeMenu}
          >
            ✕
          </button>
        </div>
        <ul className="drawer-links">
          <li>
            <a href={hrefFor({ name: "home" })} onClick={onClose}>
              {strings.nav.home}
            </a>
          </li>
          <li>
            <a
              href={hrefFor({ name: "scratchpad" })}
              onClick={onClose}
              aria-current={route.name === "scratchpad" ? "page" : undefined}
            >
              {strings.nav.scratchpad}
            </a>
          </li>
        </ul>
        {course.modules.map((module, moduleIndex) => {
          const solved = countSolved(module.lessons, progress);
          const title = moduleTitle(module.titleKey);
          return (
            <section key={module.id} className="drawer-module" data-testid="drawer-module">
              <h3>
                {strings.nav.moduleHeading(moduleIndex + 1, title)}{" "}
                <span className="module-progress" data-testid="module-progress">
                  {strings.nav.moduleProgress(solved, module.lessons.length)}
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
                        <span className="status-text">({strings.lessonStatus[status]})</span>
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
