// The Pyodide Web Worker. All user Python code runs here, never on the main thread.
import type { FunctionCheck } from "../content/types";
import { checkCode, runCode, type PythonBridge, type RawFunctionRun, type RawRun } from "./engine";
import harnessSource from "./harness.py?raw";
import type { WorkerRequest, WorkerResponse } from "./protocol";
import { PYODIDE_INDEX_URL } from "./pyodideVersion";

// Minimal slice of the Pyodide API we use; avoids a type-only npm dependency.
interface PyCallable {
  (...args: string[]): string;
}
interface Pyodide {
  runPython(code: string): unknown;
  globals: { get(name: string): unknown };
}
type LoadPyodide = (options: { indexURL: string }) => Promise<Pyodide>;

// Typed view of the worker global scope (the DOM and WebWorker libs cannot be mixed).
const scope = self as unknown as {
  postMessage(message: WorkerResponse): void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
};

const post = (message: WorkerResponse) => scope.postMessage(message);
const now = () => performance.now();

let bridgePromise: Promise<PythonBridge> | undefined;

async function createBridge(): Promise<PythonBridge> {
  // The URL is a runtime value so Vite leaves the CDN import alone.
  const module = (await import(/* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`)) as {
    loadPyodide: LoadPyodide;
  };
  const pyodide = await module.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
  pyodide.runPython(harnessSource);
  const run = pyodide.globals.get("ptr_run") as PyCallable;
  const callFunction = pyodide.globals.get("ptr_call_function") as PyCallable;
  return {
    run: (code, stdin) => JSON.parse(run(code, stdin)) as RawRun,
    callFunction: (code, stdin, check: FunctionCheck) =>
      JSON.parse(callFunction(code, stdin, JSON.stringify(check))) as RawFunctionRun,
  };
}

function load(): Promise<PythonBridge> {
  bridgePromise ??= createBridge();
  return bridgePromise;
}

async function handle(request: WorkerRequest): Promise<void> {
  const { requestId } = request;
  try {
    if (request.type === "INIT") {
      post({ type: "LOADING", requestId });
      await load();
      post({ type: "READY", requestId });
      return;
    }
    const bridge = await load();
    const result =
      request.type === "RUN"
        ? runCode(bridge, request.code, request.stdin, now)
        : checkCode(bridge, request.code, request.check, request.stdin, now);
    post({ type: "RESULT", requestId, result });
  } catch (error) {
    post({
      type: "ERROR",
      requestId,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

scope.onmessage = (event) => void handle(event.data);

// Start loading Python as soon as the worker exists.
void load().catch(() => {
  // Reported to the main thread when INIT awaits the same promise.
});
