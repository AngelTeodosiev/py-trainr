import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { hrefFor } from "../../app/router";
import { course, courseLessonIds, moduleTitle } from "../../content/loader";
import { useLanguage } from "../../i18n/LanguageSwitcher";
import { IosBackupTip } from "../backup/IosBackupTip";
import { appStore } from "../progress/store";
import { InstallButton } from "../pwa/InstallButton";
import { summarizeCourse } from "./courseSummary";

interface Props {
  titles: Record<string, string>;
  onOpenCourse: () => void;
}

const summary = summarizeCourse(course);

/** The three short blocks under the welcome; their keys live under home.about in ui.json. */
const ABOUT_BLOCKS = ["audience", "expect", "achieve"] as const;

/**
 * Welcome, the main actions, what Py-TrainR is and the course contents. "Continue" opens the last
 * lesson; on a first visit, start with lesson 1. Counts come from course.json.
 */
export function HomePage({ titles, onOpenCourse }: Props) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const [lastId, setLastId] = useState<string | undefined | null>(null);

  useEffect(() => {
    void appStore.getLastLessonId().then((id) => {
      setLastId(id && courseLessonIds.includes(id) ? id : undefined);
    });
  }, []);

  const firstId = courseLessonIds[0];
  return (
    <main className="page home">
      <div className="home-hero">
        {/* Decorative: the app name is in the top bar and in the heading. */}
        <img
          className="home-logo"
          src={`${import.meta.env.BASE_URL}icons/logo-256.png`}
          alt=""
          width={160}
          height={160}
          data-testid="home-logo"
        />
        <div className="home-welcome">
          <h1>{t("home.title")}</h1>
          <p>{t("home.intro")}</p>
          {lastId !== null && (
            <p className="home-actions">
              {lastId ? (
                <a
                  className="button primary"
                  href={hrefFor({ name: "lesson", id: lastId })}
                  data-testid="continue"
                >
                  {t("home.continue", { title: titles[lastId] ?? lastId })}
                </a>
              ) : (
                firstId && (
                  <a
                    className="button primary"
                    href={hrefFor({ name: "lesson", id: firstId })}
                    data-testid="start"
                  >
                    {t("home.start")}
                  </a>
                )
              )}{" "}
              <button type="button" onClick={onOpenCourse}>
                {t("home.openCourse")}
              </button>
            </p>
          )}
          <InstallButton />
          <IosBackupTip />
        </div>
      </div>

      <div className="home-about" data-testid="home-about">
        {ABOUT_BLOCKS.map((block) => (
          <section key={block} className="home-card">
            <h2>{t(`home.about.${block}Title`)}</h2>
            <p>{t(`home.about.${block}Text`)}</p>
          </section>
        ))}
      </div>

      <section className="home-contents" aria-labelledby="home-contents-title">
        <h2 id="home-contents-title">{t("home.contentsTitle")}</h2>
        <p className="muted" data-testid="home-lesson-total">
          {t("home.contentsIntro", { count: summary.lessonCount, modules: summary.modules.length })}
        </p>
        <ol className="home-modules">
          {summary.modules.map((module) => {
            const title = moduleTitle(module.id, lang);
            return (
              <li key={module.id} data-testid="home-module">
                {module.firstLessonId ? (
                  <a href={hrefFor({ name: "lesson", id: module.firstLessonId })}>{title}</a>
                ) : (
                  title
                )}{" "}
                <span className="muted" data-testid="home-module-count">
                  {t("home.moduleLessons", { count: module.lessonCount })}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </main>
  );
}
