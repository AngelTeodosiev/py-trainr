// The Pyodide Web Worker. All user Python code runs here, never on the main thread.
import { createBridge, type PyodideLike } from "./bridge";
import { checkCode, runCode, type PythonBridge } from "./engine";
import type { WorkerRequest, WorkerResponse } from "./protocol";
import { PYODIDE_INDEX_URL } from "./pyodideVersion";

type LoadPyodide = (options: { indexURL: string }) => Promise<PyodideLike>;

// Typed view of the worker global scope (the DOM and WebWorker libs cannot be mixed).
const scope = self as unknown as {
  postMessage(message: WorkerResponse): void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
};

const post = (message: WorkerResponse) => scope.postMessage(message);
const now = () => performance.now();

let bridgePromise: Promise<PythonBridge> | undefined;

async function loadBridge(): Promise<PythonBridge> {
  // The URL is a runtime value so Vite leaves the CDN import alone.
  const module = (await import(/* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`)) as {
    loadPyodide: LoadPyodide;
  };
  return createBridge(await module.loadPyodide({ indexURL: PYODIDE_INDEX_URL }));
}

function load(): Promise<PythonBridge> {
  bridgePromise ??= loadBridge();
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
