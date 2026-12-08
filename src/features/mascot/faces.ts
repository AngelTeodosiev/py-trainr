// The robot from the logo, as text faces in the mono font (docs/ux.md §7a). The faces are
// decorative: they are aria-hidden and always sit next to a text that says the same thing.
import { isCheckResult } from "../../worker/protocol";
import type { PythonStatus } from "../../worker/runner";
import type { Outcome } from "../results/ResultsPanel";

/** The only place the faces are defined. */
export const FACES = {
  idle: "{-_-}",
  loading: "{'.'}",
  passed: "{^_^}",
  failed: "{'o'}",
  hint: "{'?'}",
  timeout: "{x_x}",
  offline: "{-.-}",
} as const;

export type Mood = keyof typeof FACES;

export function pythonMood(status: PythonStatus): Mood {
  if (status === "ready") return "idle";
  if (status === "failed") return "failed";
  return "loading"; // loading and restarting
}

/** The face for the results panel. A run without tests has nothing to celebrate: it stays idle. */
export function outcomeMood(outcome: Outcome): Mood {
  switch (outcome.kind) {
    case "idle":
      return "idle";
    case "pending":
      return "loading";
    case "error":
      return outcome.code === "timeout" ? "timeout" : "failed";
    case "result": {
      const { result } = outcome;
      if (result.error) return "failed";
      if (isCheckResult(result)) return result.passed ? "passed" : "failed";
      return "idle";
    }
  }
}
