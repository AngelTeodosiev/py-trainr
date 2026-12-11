import type { Course } from "../../content/types";

export interface ModuleSummary {
  id: string;
  /** 1-based position in the course. */
  number: number;
  firstLessonId: string | undefined;
  lessonCount: number;
}

/** What the home page says about the course, read from course.json so it stays true as it grows. */
export function summarizeCourse(course: Course): {
  modules: ModuleSummary[];
  lessonCount: number;
} {
  const modules = course.modules.map((module, index) => ({
    id: module.id,
    number: index + 1,
    firstLessonId: module.lessons[0],
    lessonCount: module.lessons.length,
  }));
  return { modules, lessonCount: modules.reduce((sum, module) => sum + module.lessonCount, 0) };
}
