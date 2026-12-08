import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { hrefFor } from "../../app/router";
import { courseLessonIds } from "../../content/loader";
import { IosBackupTip } from "../backup/IosBackupTip";
import { appStore } from "../progress/store";
import { InstallButton } from "../pwa/InstallButton";

interface Props {
  titles: Record<string, string>;
  onOpenCourse: () => void;
}

/** "Continue" opens the last lesson; on a first visit, start with lesson 1. */
export function HomePage({ titles, onOpenCourse }: Props) {
  const { t } = useTranslation();
  const [lastId, setLastId] = useState<string | undefined | null>(null);

  useEffect(() => {
    void appStore.getLastLessonId().then((id) => {
      setLastId(id && courseLessonIds.includes(id) ? id : undefined);
    });
  }, []);

  const firstId = courseLessonIds[0];
  return (
    <main className="page home">
      {/* Decorative: the app name is in the top bar and the heading says what the app is. */}
      <img
        className="home-logo"
        src={`${import.meta.env.BASE_URL}icons/logo-256.png`}
        alt=""
        width={160}
        height={160}
        data-testid="home-logo"
      />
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
    </main>
  );
}
