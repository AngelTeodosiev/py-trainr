import { describe, expect, it, vi } from "vitest";
import { afterCheck, emptyProgress } from "./progress";
import { AppStore, keys, type KeyValueStore } from "./store";

function memoryStore(
  initial: Record<string, unknown> = {},
): KeyValueStore & { data: Map<string, unknown> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    get: async <T>(key: string) => data.get(key) as T | undefined,
    set: async (key, value) => void data.set(key, structuredClone(value)),
    del: async (key) => void data.delete(key),
  };
}

const now = new Date("2026-12-07T10:00:00Z");

describe("AppStore", () => {
  it("uses the spec keys", () => {
    expect(keys.progress("01-first-steps/01-hello")).toBe("progress:01-first-steps/01-hello");
    expect(keys.draft("x/y")).toBe("draft:x/y");
    expect(keys.scratchpad).toBe("scratchpad");
    expect(keys.meta).toBe("meta");
  });

  it("returns empty progress for unknown lessons and loads stored progress", async () => {
    const stored = afterCheck(emptyProgress(), true, now);
    const store = new AppStore(memoryStore({ "progress:a/b": stored }));
    expect(store.getProgress("a/b").status).toBe("not_started");
    await store.loadProgress(["a/b", "c/d"]);
    expect(store.getProgress("a/b")).toEqual(stored);
    expect(store.getProgress("c/d")).toEqual(emptyProgress());
  });

  it("fills fields missing in older stored progress", async () => {
    const store = new AppStore(
      memoryStore({ "progress:a/b": { status: "in_progress", attempts: 3 } }),
    );
    await store.loadProgress(["a/b"]);
    expect(store.getProgress("a/b")).toMatchObject({ attempts: 3, failedChecks: 0, hintsUsed: 0 });
  });

  it("writes progress through and notifies subscribers", async () => {
    const kv = memoryStore();
    const store = new AppStore(kv);
    const listener = vi.fn();
    store.subscribe(listener);
    const before = store.getVersion();
    await store.updateProgress("a/b", (p) => afterCheck(p, false, now));
    expect(kv.data.get("progress:a/b")).toMatchObject({ attempts: 1, failedChecks: 1 });
    expect(listener).toHaveBeenCalled();
    expect(store.getVersion()).toBeGreaterThan(before);
  });

  it("does not write when an update changes nothing", async () => {
    const kv = memoryStore();
    const store = new AppStore(kv);
    await store.updateProgress("a/b", (p) => p);
    expect(kv.data.has("progress:a/b")).toBe(false);
  });

  it("saves, restores and clears drafts", async () => {
    const store = new AppStore(memoryStore());
    await store.saveDraft("a/b", "print(1)");
    expect(await store.getDraft("a/b")).toBe("print(1)");
    await store.clearDraft("a/b");
    expect(await store.getDraft("a/b")).toBeUndefined();
  });

  it("keeps the scratchpad and the last lesson", async () => {
    const kv = memoryStore();
    const store = new AppStore(kv);
    await store.saveScratchpad({ code: "x = input()", stdin: "5" });
    await store.setLastLessonId("a/b");
    expect(await store.getScratchpad()).toEqual({ code: "x = input()", stdin: "5" });
    expect(await store.getLastLessonId()).toBe("a/b");
    expect(kv.data.get("meta")).toEqual({ schemaVersion: 1, lastLessonId: "a/b" });
  });
});
