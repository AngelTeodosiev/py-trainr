import { useCallback, useState } from "react";
import type { CheckResult, RunResult } from "../../worker/protocol";
import { RunnerError } from "../../worker/runner";
import type { Outcome } from "../results/ResultsPanel";
import { pythonRunner } from "./pythonRunner";

/** Runs one Python action at a time and exposes its outcome for the results panel. */
export function useRunAction() {
  const [outcome, setOutcome] = useState<Outcome>({ kind: "idle" });
  const [busy, setBusy] = useState(false);

  const execute = useCallback(
    async <T extends RunResult | CheckResult>(action: () => Promise<T>): Promise<T | undefined> => {
      setBusy(true);
      setOutcome({ kind: "pending", waitingForPython: pythonRunner.status.status !== "ready" });
      try {
        const result = await action();
        setOutcome({ kind: "result", result });
        return result;
      } catch (error) {
        setOutcome(
          error instanceof RunnerError
            ? { kind: "error", code: error.code, message: error.message }
            : { kind: "error", code: "unknown", message: String(error) },
        );
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const reset = useCallback(() => setOutcome({ kind: "idle" }), []);

  return { outcome, busy, execute, reset };
}
