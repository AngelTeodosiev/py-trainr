// Export and import of all local data (docs/spec.md §4.4 and §5.4).
//   { "app": "py-trainr", "schemaVersion": 1, "exportedAt": "...", "data": { "<key>": value } }

export const BACKUP_APP = "py-trainr";
export const BACKUP_SCHEMA_VERSION = 1;

export interface Backup {
  app: typeof BACKUP_APP;
  schemaVersion: number;
  exportedAt: string;
  data: Record<string, unknown>;
}

/** The keys of spec §5.4; nothing else is exported, imported or cleared. */
const APP_KEY = /^(progress:|draft:)[a-z0-9-]+\/[a-z0-9-]+$|^(scratchpad|settings|meta)$/;

export const isAppKey = (key: string): boolean => APP_KEY.test(key);

/** The storage this module needs; idb-keyval in the app, a Map in tests. */
export interface BackupStorage {
  entries(): Promise<[IDBValidKey, unknown][]>;
  setMany(entries: [string, unknown][]): Promise<void>;
  delMany(keys: string[]): Promise<void>;
}

export async function createBackup(storage: BackupStorage, now = new Date()): Promise<Backup> {
  const data: Record<string, unknown> = {};
  for (const [key, value] of await storage.entries()) {
    if (typeof key === "string" && isAppKey(key)) data[key] = value;
  }
  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    data,
  };
}

export function backupFileName(backup: Backup): string {
  return `py-trainr-backup-${backup.exportedAt.slice(0, 10)}.json`;
}

export type BackupError = "notJson" | "notBackup" | "newerVersion" | "badData";

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: BackupError };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Checks a file's text before anything is overwritten. */
export function parseBackup(text: string): ParseResult {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, error: "notJson" };
  }
  if (!isObject(value) || value.app !== BACKUP_APP || typeof value.schemaVersion !== "number") {
    return { ok: false, error: "notBackup" };
  }
  if (value.schemaVersion > BACKUP_SCHEMA_VERSION) return { ok: false, error: "newerVersion" };
  if (
    value.schemaVersion < 1 ||
    !Number.isInteger(value.schemaVersion) ||
    typeof value.exportedAt !== "string" ||
    !isObject(value.data) ||
    !Object.entries(value.data).every(([key, entry]) => isAppKey(key) && isObject(entry))
  ) {
    return { ok: false, error: "badData" };
  }
  return { ok: true, backup: value as unknown as Backup };
}

/** How many lessons a backup has progress for (shown in the confirmation). */
export function lessonCount(backup: Backup): number {
  return Object.keys(backup.data).filter((key) => key.startsWith("progress:")).length;
}

/** Replaces every app key with the backup's data. */
export async function restoreBackup(storage: BackupStorage, backup: Backup): Promise<void> {
  const existing = (await storage.entries())
    .map(([key]) => key)
    .filter((key): key is string => typeof key === "string" && isAppKey(key));
  await storage.delMany(existing);
  await storage.setMany(Object.entries(backup.data));
}
