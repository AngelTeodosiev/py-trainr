// Connects a loaded Pyodide runtime to the harness. Shared by the worker and the content test.
import type { PythonCheck } from "../content/types";
import type { PythonBridge, RawCheckRun, RawRun } from "./engine";
import harnessSource from "./harness.py?raw";

type PyCallable = (...args: string[]) => string;

/** The slice of the Pyodide API we use; avoids importing Pyodide's own types in the app. */
export interface PyodideLike {
  runPython(code: string): unknown;
  globals: { get(name: string): unknown };
}

export function createBridge(pyodide: PyodideLike): PythonBridge {
  pyodide.runPython(harnessSource);
  const run = pyodide.globals.get("ptr_run") as PyCallable;
  const check = pyodide.globals.get("ptr_check") as PyCallable;
  return {
    run: (code, stdin) => JSON.parse(run(code, stdin)) as RawRun,
    check: (code, stdin, config: PythonCheck) =>
      JSON.parse(check(code, stdin, JSON.stringify(config))) as RawCheckRun,
  };
}
