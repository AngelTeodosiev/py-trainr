// Loads course content at runtime. Lesson and text files are separate lazy chunks (Vite glob), so a
// lesson is fetched only when it is opened. Adding a lesson or a translation needs no change in src/.
import courseJson from "../../content/course.json";
import type { Course, CourseModule, Lesson, LessonText } from "./types";

/** Lesson text language. Phase 3 replaces this with the selected language. */
export const LESSON_LANG = "bg";
export const FALLBACK_LANG = "en";

const lessonFiles = import.meta.glob<Lesson>(
  ["/content/lessons/**/*.json", "/content/fixtures/*.json"],
  { import: "default" },
);
const textFiles = import.meta.glob<LessonText>("/content/i18n/*/lessons/**/*.json", {
  import: "default",
});

export const course = courseJson as Course;
export const courseLessonIds: readonly string[] = course.modules.flatMap((m) => m.lessons);

function lessonPath(id: string): string {
  return id.startsWith("fixtures/")
    ? `/content/fixtures/${id.slice("fixtures/".length)}.json`
    : `/content/lessons/${id}.json`;
}

export function lessonExists(id: string): boolean {
  return lessonPath(id) in lessonFiles;
}

export async function loadLesson(id: string): Promise<Lesson | undefined> {
  const load = lessonFiles[lessonPath(id)];
  return load ? load() : undefined;
}

/** Text in `lang`, falling back to English. */
export async function loadLessonText(
  id: string,
  lang: string = LESSON_LANG,
): Promise<LessonText | undefined> {
  for (const candidate of [lang, FALLBACK_LANG]) {
    const load = textFiles[`/content/i18n/${candidate}/lessons/${id}.json`];
    if (load) return load();
  }
  return undefined;
}

/** Titles of every course lesson, for the drawer and navigation. */
export async function loadLessonTitles(
  lang: string = LESSON_LANG,
): Promise<Record<string, string>> {
  const entries = await Promise.all(
    courseLessonIds.map(async (id) => [id, (await loadLessonText(id, lang))?.title ?? id] as const),
  );
  return Object.fromEntries(entries);
}

export interface LessonPosition {
  module: CourseModule;
  moduleNumber: number;
  /** 1-based position inside the module. */
  numberInModule: number;
  previousId?: string;
  nextId?: string;
}

/** Where a lesson sits in the course; undefined for fixtures and unknown ids. */
export function lessonPosition(id: string): LessonPosition | undefined {
  const index = courseLessonIds.indexOf(id);
  if (index < 0) return undefined;
  const moduleIndex = course.modules.findIndex((m) => m.lessons.includes(id));
  const module = course.modules[moduleIndex] as CourseModule;
  return {
    module,
    moduleNumber: moduleIndex + 1,
    numberInModule: module.lessons.indexOf(id) + 1,
    previousId: courseLessonIds[index - 1],
    nextId: courseLessonIds[index + 1],
  };
}
