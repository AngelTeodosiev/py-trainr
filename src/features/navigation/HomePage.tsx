import { useEffect, useState } from "react";
import { hrefFor } from "../../app/router";
import { courseLessonIds } from "../../content/loader";
import { strings } from "../../strings";
import { appStore } from "../progress/store";

interface Props {
  titles: Record<string, string>;
  onOpenCourse: () => void;
}

/** "Continue" opens the last lesson; on a first visit, start with lesson 1. */
export function HomePage({ titles, onOpenCourse }: Props) {
  const [lastId, setLastId] = useState<string | undefined | null>(null);

  useEffect(() => {
    void appStore.getLastLessonId().then((id) => {
      setLastId(id && courseLessonIds.includes(id) ? id : undefined);
    });
  }, []);

  const firstId = courseLessonIds[0];
  return (
    <main className="page home">
      <h1>{strings.home.title}</h1>
      <p>{strings.home.intro}</p>
      {lastId !== null && (
        <p className="home-actions">
          {lastId ? (
            <a
              className="button primary"
              href={hrefFor({ name: "lesson", id: lastId })}
              data-testid="continue"
            >
              {strings.home.continue(titles[lastId] ?? lastId)}
            </a>
          ) : (
            firstId && (
              <a
                className="button primary"
                href={hrefFor({ name: "lesson", id: firstId })}
                data-testid="start"
              >
                {strings.home.start}
              </a>
            )
          )}{" "}
          <button type="button" onClick={onOpenCourse}>
            {strings.home.openCourse}
          </button>
        </p>
      )}
    </main>
  );
}
