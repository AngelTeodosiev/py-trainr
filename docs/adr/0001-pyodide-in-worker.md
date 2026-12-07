# ADR 0001: Pyodide in a Web Worker, pinned and loaded from the CDN

- Status: accepted (Phase 1)
- Date: 2026-12-07

## Context

Py-TrainR runs learners' Python code in the browser with no backend. Learner code can loop forever,
print a lot, or crash. The UI must stay responsive, and we must be able to stop runaway code.

## Decision

- Python runs in **Pyodide 314.0.8** (CPython 3.14), the npm `latest` tag on 2026-12-07.
  Starting with this release line, Pyodide version numbers follow the Python version
  (314 = Python 3.14).
- Pyodide is loaded from `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/`. The version lives in one
  constant, `src/worker/pyodideVersion.ts`. It is not an npm dependency: the worker uses a small local
  type for the few Pyodide APIs it calls.
- Pyodide lives in a **module Web Worker** (`src/worker/pyodide.worker.ts`). The worker starts loading
  as soon as the app opens. The main thread never runs user code.
- A Python harness (`src/worker/harness.py`) is loaded once. For each request it:
  - creates a fresh namespace (no variables survive between runs);
  - swaps `sys.stdin`, `sys.stdout` and `sys.stderr` for in-memory streams, with output capped at 64 KB;
  - compiles first, so syntax errors (`SyntaxError`, `IndentationError`) are told apart from runtime
    errors. Runtime tracebacks keep only the user's frames.
  - returns a JSON string, so no Python proxies cross into JavaScript.
- Pass/fail is decided in TypeScript (`src/checks/`, `src/worker/engine.ts`), so that logic is
  unit-tested without Pyodide.
- Timeouts are enforced on the main thread (`src/worker/runner.ts`). On expiry the worker is
  terminated and a new one is created. Pyodide cannot interrupt a busy worker without
  `SharedArrayBuffer`, and that would need cross-origin isolation headers, which GitHub Pages cannot set.

## Consequences

- A timeout costs a Pyodide reload (from the browser HTTP cache after the first visit, so a few seconds).
  Queued requests wait for the new worker.
- The first visit needs a network connection to the CDN. Offline support is a Phase 4 task.
  At that point the service worker will cache the pinned Pyodide files.
- Upgrading Pyodide means changing one constant, running the full test suite and updating this ADR.
- The Worker is not a security sandbox (see `docs/spec.md` 5.3). It only protects the UI from freezes.
