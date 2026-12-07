// Types for the language-neutral lesson model (docs/content-model.md §3, §5).
// Phase 1 implements the `output` and `function` check types only.

/** Any value that can appear in lesson JSON. */
export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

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
  hidden?: boolean;
}

export interface FunctionCheck {
  type: "function";
  name: string;
  cases: FunctionCase[];
}

export type CheckConfig = OutputCheck | FunctionCheck;

export interface Lesson {
  id: string;
  concept: string;
  timeoutMs?: number;
  starterCode: string;
  stdin?: string;
  check: CheckConfig;
  solution: string;
}
