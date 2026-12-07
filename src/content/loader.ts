// Loads course content at runtime. Lesson and text files are separate lazy chunks (Vite glob), so a
// lesson is fetched only when it is opened. Adding a lesson or a translation needs no change in src/.
import courseJson from "../../content/course.json";
import type { Course, CourseModule, Lesson, LessonText } from "./types";

/** Lesson text and module titles fall back in this order after the selected language. */
const FALLBACK_LANGS = ["en", "bg"];

const lessonFiles = import.meta.glob<Lesson>(
  ["/content/lessons/**/*.json", "/content/fixtures/*.json"],
  { import: "default" },
);
const textFiles = import.meta.glob<LessonText>("/content/i18n/*/lessons/**/*.json", {
  import: "default",
});

const moduleTitleFiles = import.meta.glob<Record<string, string>>("/content/i18n/*/modules.json", {
  eager: true,
  import: "default",
});

/** Selected language, then English, then Bulgarian (the source), without repeats. */
function languageChain(lang: string): string[] {
  return [lang, ...FALLBACK_LANGS.filter((candidate) => candidate !== lang)];
}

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

/** Text in `lang`, falling back to English, then Bulgarian. */
export async function loadLessonText(id: string, lang: string): Promise<LessonText | undefined> {
  for (const candidate of languageChain(lang)) {
    const load = textFiles[`/content/i18n/${candidate}/lessons/${id}.json`];
    if (load) return load();
  }
  return undefined;
}

/** Title of a module in `lang`, falling back to English, then Bulgarian, then its id. */
export function moduleTitle(moduleId: string, lang: string): string {
  for (const candidate of languageChain(lang)) {
    const title = moduleTitleFiles[`/content/i18n/${candidate}/modules.json`]?.[moduleId];
    if (title) return title;
  }
  return moduleId;
}

/** Titles of every course lesson, for the drawer and navigation. */
export async function loadLessonTitles(lang: string): Promise<Record<string, string>> {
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
