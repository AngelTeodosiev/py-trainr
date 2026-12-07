import { useSyncExternalStore } from "react";
import { PythonRunner, type StatusInfo } from "../../worker/runner";

// One runner for the whole app. It starts loading Python when the app opens.
export const pythonRunner = new PythonRunner();

function subscribe(onChange: () => void): () => void {
  return pythonRunner.onStatus(onChange);
}

function getSnapshot(): StatusInfo {
  return pythonRunner.status;
}

export function usePythonStatus(): StatusInfo {
  return useSyncExternalStore(subscribe, getSnapshot);
}
