// Content test: runs every lesson and fixture through the real harness in Pyodide (Node).
// For each lesson: `solution` passes, every `mistakes` entry fails, `starterCode` fails.
import { createRequire } from "node:module";
import { loadPyodide } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { createBridge, type PyodideLike } from "../worker/bridge";
import { checkCode, type PythonBridge } from "../worker/engine";
import { PYODIDE_VERSION } from "../worker/pyodideVersion";
import type { Lesson } from "./types";

const lessons = Object.values(
  import.meta.glob<Lesson>(["/content/lessons/**/*.json", "/content/fixtures/*.json"], {
    eager: true,
    import: "default",
  }),
);

let bridge: PythonBridge;
const clock = () => 0;

function check(lesson: Lesson, code: string) {
  return checkCode(bridge, code, lesson.check, lesson.stdin ?? "", clock);
}

function describeFailure(lesson: Lesson, code: string): string {
  const result = check(lesson, code);
  const failed = result.cases
    .filter((c) => !c.passed)
    .map((c) => `${c.label ?? c.input ?? ""}: ${c.actual}`);
  return JSON.stringify({ error: result.error?.message, failed, stdout: result.stdout });
}

beforeAll(async () => {
  bridge = createBridge((await loadPyodide()) as unknown as PyodideLike);
}, 120_000);

it("uses the same Pyodide version in Node as on the CDN", () => {
  const require = createRequire(import.meta.url);
  const { version } = require("pyodide/package.json") as { version: string };
  expect(version).toBe(PYODIDE_VERSION);
});

it("finds lessons and fixtures", () => {
  expect(lessons.length).toBeGreaterThan(0);
});

describe.each(lessons.map((lesson) => [lesson.id, lesson] as const))("%s", (_id, lesson) => {
  it("accepts the solution", () => {
    expect(check(lesson, lesson.solution).passed, describeFailure(lesson, lesson.solution)).toBe(
      true,
    );
  });

  it("rejects the starter code", () => {
    expect(check(lesson, lesson.starterCode).passed).toBe(false);
  });

  it.each((lesson.mistakes ?? []).map((code, index) => [index + 1, code] as const))(
    "rejects mistake %i",
    (_index, code) => {
      expect(check(lesson, code).passed).toBe(false);
    },
  );
});
