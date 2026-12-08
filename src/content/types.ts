// Types for the content model (docs/content-model.md). JSON Schemas in content/schema/ are the
// source of truth for validation; these types mirror them for the app.

/** Any value that can appear in lesson JSON. */
export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

/** JSON has no tuple or set; with expectedType, `expected` is written as an array. */
export type ExpectedType = "tuple" | "set";

export interface OutputCase {
  stdin?: string;
  expected: string;
  hidden?: boolean;
}

/** Either one expected output, or several cases with their own stdin. */
export type OutputCheck =
  | { type: "output"; expected: string; cases?: undefined }
  | { type: "output"; cases: OutputCase[]; expected?: undefined };

export interface FunctionCase {
  args?: JsonValue[];
  kwargs?: Record<string, JsonValue>;
  expected: JsonValue;
  expectedType?: ExpectedType;
  hidden?: boolean;
}

export interface FunctionCheck {
  type: "function";
  name: string;
  cases: FunctionCase[];
}

export type ClassStep =
  | {
      call: string;
      args?: JsonValue[];
      kwargs?: Record<string, JsonValue>;
      expected?: JsonValue;
      expectedType?: ExpectedType;
    }
  | { attr: string; expected: JsonValue; expectedType?: ExpectedType };

export interface ClassCase {
  init?: { args?: JsonValue[]; kwargs?: Record<string, JsonValue> };
  steps: ClassStep[];
  hidden?: boolean;
}

export interface ClassCheck {
  type: "class";
  name: string;
  cases: ClassCase[];
}

export interface CustomCheck {
  type: "custom";
  /** Python run after the user's code in the same namespace; each top-level assert is one case. */
  test: string;
}

export type CheckConfig = OutputCheck | FunctionCheck | ClassCheck | CustomCheck;

/** Checks evaluated by the Python harness (everything except `output`). */
export type PythonCheck = FunctionCheck | ClassCheck | CustomCheck;

export interface Lesson {
  id: string;
  concept: string;
  timeoutMs?: number;
  starterCode: string;
  stdin?: string;
  check: CheckConfig;
  solution: string;
  mistakes?: string[];
}

export interface LessonText {
  title: string;
  theory: string;
  analogy?: string;
  example: { code: string; explanation: string };
  task: string;
  hints: [string, string];
  solutionExplanation: string;
  whyItMatters: string;
  /** Texts for the `msg.*` keys that a custom check uses as assert messages. */
  assertMessages?: Record<string, string>;
}

export interface CourseModule {
  id: string;
  lessons: string[];
}

export interface Course {
  schemaVersion: 1;
  modules: CourseModule[];
}
