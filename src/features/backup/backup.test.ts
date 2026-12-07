import { describe, expect, it } from "vitest";
import {
  backupFileName,
  createBackup,
  lessonCount,
  parseBackup,
  restoreBackup,
  type BackupStorage,
} from "./backup";

function memoryStorage(initial: Record<string, unknown>) {
  const map = new Map<string, unknown>(Object.entries(initial));
  const storage: BackupStorage = {
    entries: async () => [...map.entries()],
    setMany: async (entries) => entries.forEach(([key, value]) => map.set(key, value)),
    delMany: async (keys) => keys.forEach((key) => map.delete(key)),
  };
  return { storage, map };
}

const progress = { status: "solved", attempts: 2, failedChecks: 1, hintsUsed: 0 };

describe("createBackup", () => {
  it("exports the app keys in the spec format and nothing else", async () => {
    const { storage } = memoryStorage({
      "progress:01-first-steps/01-hello": progress,
      "draft:01-first-steps/02-print-many": { code: "print(1)", updatedAt: "x" },
      scratchpad: { code: "", stdin: "" },
      settings: { language: "fr" },
      meta: { schemaVersion: 1 },
      "unrelated-key": { secret: true },
    });
    const backup = await createBackup(storage, new Date("2026-12-07T10:00:00Z"));
    expect(backup).toMatchObject({
      app: "py-trainr",
      schemaVersion: 1,
      exportedAt: "2026-12-07T10:00:00.000Z",
    });
    expect(Object.keys(backup.data).sort()).toEqual([
      "draft:01-first-steps/02-print-many",
      "meta",
      "progress:01-first-steps/01-hello",
      "scratchpad",
      "settings",
    ]);
    expect(backupFileName(backup)).toBe("py-trainr-backup-2026-12-07.json");
    expect(lessonCount(backup)).toBe(1);
  });
});

describe("parseBackup", () => {
  const valid = {
    app: "py-trainr",
    schemaVersion: 1,
    exportedAt: "2026-12-07T10:00:00.000Z",
    data: { "progress:01-first-steps/01-hello": progress },
  };

  it("accepts an exported file", () => {
    expect(parseBackup(JSON.stringify(valid))).toEqual({ ok: true, backup: valid });
  });

  it.each([
    ["not JSON", "{oops", "notJson"],
    ["another app", JSON.stringify({ ...valid, app: "other" }), "notBackup"],
    ["an array", "[]", "notBackup"],
    ["a newer version", JSON.stringify({ ...valid, schemaVersion: 2 }), "newerVersion"],
    ["version 0", JSON.stringify({ ...valid, schemaVersion: 0 }), "badData"],
    ["an unknown key", JSON.stringify({ ...valid, data: { other: {} } }), "badData"],
    ["a non-object value", JSON.stringify({ ...valid, data: { settings: "x" } }), "badData"],
    ["no data", JSON.stringify({ ...valid, data: undefined }), "badData"],
  ])("rejects %s", (_name, text, error) => {
    expect(parseBackup(text)).toEqual({ ok: false, error });
  });
});

describe("restoreBackup", () => {
  it("replaces every app key and leaves other keys alone", async () => {
    const { storage, map } = memoryStorage({
      "progress:01-first-steps/03-comments": progress,
      settings: { language: "bg" },
      "unrelated-key": 1,
    });
    await restoreBackup(storage, {
      app: "py-trainr",
      schemaVersion: 1,
      exportedAt: "2026-12-07T10:00:00.000Z",
      data: { "progress:01-first-steps/01-hello": progress, settings: { language: "fr" } },
    });
    expect(Object.fromEntries(map)).toEqual({
      "progress:01-first-steps/01-hello": progress,
      settings: { language: "fr" },
      "unrelated-key": 1,
    });
  });

  it("round-trips through export and import", async () => {
    const source = memoryStorage({ meta: { schemaVersion: 1, lastLessonId: "a/b" } });
    const text = JSON.stringify(await createBackup(source.storage));
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error(parsed.error);
    const target = memoryStorage({});
    await restoreBackup(target.storage, parsed.backup);
    expect(Object.fromEntries(target.map)).toEqual(Object.fromEntries(source.map));
  });
});
