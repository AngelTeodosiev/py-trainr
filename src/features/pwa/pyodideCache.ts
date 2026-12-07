// Keeps the pinned Pyodide release in the service worker's cache, so lessons run offline.
//
// On the very first visit the page is not yet controlled by the service worker, so Pyodide's own
// requests bypass it. Instead of waiting for a second visit, the page fills the same cache the
// service worker serves from (CacheFirst, see vite.config.ts).
import { PYODIDE_CACHE_NAME, PYODIDE_FILES, PYODIDE_INDEX_URL } from "../../worker/pyodideVersion";

export const pyodideUrls = PYODIDE_FILES.map((file) => `${PYODIDE_INDEX_URL}${file}`);

/** The subset of the Cache Storage API this module uses (injectable for tests). */
export interface CacheStorageLike {
  open(name: string): Promise<{
    match(url: string, options?: { ignoreVary?: boolean }): Promise<unknown>;
    add(url: string): Promise<void>;
  }>;
  keys(): Promise<string[]>;
  delete(name: string): Promise<boolean>;
}

/** True when every Pyodide file is cached. */
export async function isPyodideCached(storage: CacheStorageLike): Promise<boolean> {
  const cache = await storage.open(PYODIDE_CACHE_NAME);
  const hits = await Promise.all(pyodideUrls.map((url) => cache.match(url, { ignoreVary: true })));
  return hits.every(Boolean);
}

/**
 * Downloads the missing Pyodide files into the cache and removes caches of older Pyodide releases.
 * Resolves to true when everything is cached; false when the network failed.
 */
export async function ensurePyodideCached(storage: CacheStorageLike): Promise<boolean> {
  for (const name of await storage.keys()) {
    if (name.startsWith("pyodide-") && name !== PYODIDE_CACHE_NAME) await storage.delete(name);
  }
  const cache = await storage.open(PYODIDE_CACHE_NAME);
  try {
    for (const url of pyodideUrls) {
      if (!(await cache.match(url, { ignoreVary: true }))) await cache.add(url);
    }
    return true;
  } catch {
    return false;
  }
}
