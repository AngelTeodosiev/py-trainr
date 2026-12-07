// Pinned Pyodide release, loaded from the jsDelivr CDN.
// See docs/adr/0001-pyodide-in-worker.md before changing it.
export const PYODIDE_VERSION = "314.0.8";
export const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

/** The service worker cache that keeps this release for offline use (docs/adr/0004). */
export const PYODIDE_CACHE_NAME = `pyodide-${PYODIDE_VERSION}`;

/** The files Pyodide loads to run and check lessons (no extra packages are used). */
export const PYODIDE_FILES = [
  "pyodide.mjs",
  "pyodide.asm.mjs",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
] as const;
