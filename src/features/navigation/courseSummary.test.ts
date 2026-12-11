import { describe, expect, it } from "vitest";
import { course } from "../../content/loader";
import { summarizeCourse } from "./courseSummary";

describe("summarizeCourse", () => {
  it("counts modules and lessons and finds each module's first lesson", () => {
    const summary = summarizeCourse({
      schemaVersion: 1,
      modules: [
        { id: "a", lessons: ["a/1", "a/2"] },
        { id: "b", lessons: ["b/1"] },
        { id: "c", lessons: [] },
      ],
    });
    expect(summary.lessonCount).toBe(3);
    expect(summary.modules).toEqual([
      { id: "a", number: 1, firstLessonId: "a/1", lessonCount: 2 },
      { id: "b", number: 2, firstLessonId: "b/1", lessonCount: 1 },
      { id: "c", number: 3, firstLessonId: undefined, lessonCount: 0 },
    ]);
  });

  it("matches course.json, so a new module or lesson needs no change in src/", () => {
    const summary = summarizeCourse(course);
    expect(summary.modules.map((module) => module.id)).toEqual(
      course.modules.map((module) => module.id),
    );
    expect(summary.lessonCount).toBe(course.modules.flatMap((module) => module.lessons).length);
  });
});
