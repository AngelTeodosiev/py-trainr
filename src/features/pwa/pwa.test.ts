import { describe, expect, it, vi } from "vitest";
import { PYODIDE_CACHE_NAME } from "../../worker/pyodideVersion";
import { flushPendingSaves, registerFlusher, trackWrite } from "../progress/pendingSaves";
import {
  ensurePyodideCached,
  isPyodideCached,
  pyodideUrls,
  type CacheStorageLike,
} from "./pyodideCache";
import { isIos, PwaStore, type InstallPromptEvent } from "./pwaState";

/** An in-memory Cache Storage; `failOn` makes add() reject for that URL. */
function fakeCaches(names: string[] = [], failOn?: string) {
  const stores = new Map<string, Set<string>>(names.map((name) => [name, new Set()]));
  const storage: CacheStorageLike = {
    async open(name) {
      const store = stores.get(name) ?? new Set<string>();
      stores.set(name, store);
      return {
        match: async (url) => (store.has(url) ? {} : undefined),
        add: async (url) => {
          if (url === failOn) throw new TypeError("Failed to fetch");
          store.add(url);
        },
      };
    },
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
  };
  return { storage, stores };
}

describe("pyodide cache", () => {
  it("downloads every Pyodide file and reports it cached", async () => {
    const { storage, stores } = fakeCaches();
    expect(await isPyodideCached(storage)).toBe(false);
    expect(await ensurePyodideCached(storage)).toBe(true);
    expect([...(stores.get(PYODIDE_CACHE_NAME) ?? [])]).toEqual(pyodideUrls);
    expect(await isPyodideCached(storage)).toBe(true);
  });

  it("removes caches of older Pyodide releases and keeps the others", async () => {
    const { storage, stores } = fakeCaches(["pyodide-0.29.0", "workbox-precache-v2"]);
    await ensurePyodideCached(storage);
    expect([...stores.keys()].sort()).toEqual([PYODIDE_CACHE_NAME, "workbox-precache-v2"].sort());
  });

  it("reports false when the network fails", async () => {
    const { storage } = fakeCaches([], pyodideUrls[2]);
    expect(await ensurePyodideCached(storage)).toBe(false);
    expect(await isPyodideCached(storage)).toBe(false);
  });
});

describe("PwaStore", () => {
  it("is ready offline only when both the app and Python are cached", () => {
    const store = new PwaStore();
    store.set({ shellCached: true });
    expect(store.readyOffline).toBe(false);
    store.set({ pythonCached: true });
    expect(store.readyOffline).toBe(true);
  });

  it("shows an update only when one is waiting, and applies it only on reload()", async () => {
    const store = new PwaStore();
    const listener = vi.fn();
    store.subscribe(listener);
    const apply = vi.fn(async () => undefined);
    store.updateFound(apply);
    expect(store.get().updateWaiting).toBe(true);
    expect(listener).toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    await store.reload();
    expect(apply).toHaveBeenCalledOnce();
  });

  it("uses an install prompt once", async () => {
    const prompt = {
      prompt: vi.fn(async () => undefined),
      userChoice: Promise.resolve({ outcome: "accepted" as const }),
    } as unknown as InstallPromptEvent;
    const store = new PwaStore({ installPrompt: prompt });
    expect(await store.install()).toBe(true);
    expect(store.get().installPrompt).toBeUndefined();
    expect(await store.install()).toBe(false);
  });
});

describe("pendingSaves", () => {
  it("starts debounced saves and waits for every write before a reload", async () => {
    const order: string[] = [];
    let finish: () => void = () => undefined;
    const unregister = registerFlusher(() => {
      order.push("flush");
      void trackWrite(
        new Promise<void>((resolve) => {
          finish = () => {
            order.push("written");
            resolve();
          };
        }),
      );
    });
    const done = flushPendingSaves().then(() => order.push("reload"));
    await Promise.resolve();
    expect(order).toEqual(["flush"]);
    finish();
    await done;
    expect(order).toEqual(["flush", "written", "reload"]);
    unregister();
  });

  it("does not wait forever on a failed write", async () => {
    void trackWrite(Promise.reject(new Error("quota"))).catch(() => undefined);
    await expect(flushPendingSaves()).resolves.toBeUndefined();
  });
});

describe("isIos", () => {
  it("detects iPhone and iPadOS, not desktop Safari", () => {
    expect(isIos("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5)).toBe(true);
    expect(isIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe(true);
    expect(isIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe(false);
    expect(isIos("Mozilla/5.0 (Linux; Android 15)", 5)).toBe(false);
  });
});
