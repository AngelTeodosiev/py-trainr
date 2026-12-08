// Local persistence in IndexedDB (idb-keyval). Keys and values follow docs/spec.md §5.4.
import { useSyncExternalStore } from "react";
import { del, delMany, entries, get, set, setMany } from "idb-keyval";
import type { BackupStorage } from "../backup/backup";
import { trackWrite } from "./pendingSaves";
import { emptyProgress, type LessonProgress } from "./progress";

export interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  del(key: string): Promise<void>;
}

export const idbStore: KeyValueStore = {
  get,
  // Writes are tracked so a reload can wait for them (see pendingSaves.ts).
  set: (key, value) => trackWrite(set(key, value)),
  del: (key) => trackWrite(del(key)),
};

/** Every stored entry, for export and import (src/features/backup). */
export const idbBackupStorage: BackupStorage = {
  entries: () => entries(),
  setMany: (values) => trackWrite(setMany(values)),
  delMany: (keys) => trackWrite(delMany(keys)),
};

export interface Draft {
  code: string;
  updatedAt: string;
}

export interface Scratchpad {
  code: string;
  stdin: string;
}

export interface Meta {
  schemaVersion: 1;
  lastLessonId?: string;
}

/** spec §5.4. */
export interface Settings {
  language?: string;
  /** The one-time iOS tip about exporting a backup was dismissed. */
  iosBackupTipDismissed?: boolean;
  /** "system" (default) follows prefers-color-scheme (src/features/theme). */
  theme?: "system" | "light" | "dark";
}

export const keys = {
  progress: (lessonId: string) => `progress:${lessonId}`,
  draft: (lessonId: string) => `draft:${lessonId}`,
  scratchpad: "scratchpad",
  settings: "settings",
  meta: "meta",
} as const;

/**
 * Progress is cached in memory so the drawer and the lesson page read it synchronously;
 * every change is written through to storage and announced to subscribers.
 */
export class AppStore {
  private readonly progress = new Map<string, LessonProgress>();
  private readonly listeners = new Set<() => void>();
  private version = 0;

  constructor(private readonly kv: KeyValueStore) {}

  /** Read stored progress for these lessons into the cache. */
  async loadProgress(lessonIds: readonly string[]): Promise<void> {
    const values = await Promise.all(
      lessonIds.map((id) => this.kv.get<LessonProgress>(keys.progress(id))),
    );
    lessonIds.forEach((id, index) => {
      const value = values[index];
      // Fill fields added later (e.g. failedChecks) with defaults.
      if (value) this.progress.set(id, { ...emptyProgress(), ...value });
    });
    this.changed();
  }

  getProgress(lessonId: string): LessonProgress {
    return this.progress.get(lessonId) ?? emptyProgress();
  }

  async updateProgress(
    lessonId: string,
    update: (progress: LessonProgress) => LessonProgress,
  ): Promise<LessonProgress> {
    const before = this.getProgress(lessonId);
    const after = update(before);
    if (after === before) return before;
    this.progress.set(lessonId, after);
    this.changed();
    await this.kv.set(keys.progress(lessonId), after);
    return after;
  }

  async getDraft(lessonId: string): Promise<string | undefined> {
    return (await this.kv.get<Draft>(keys.draft(lessonId)))?.code;
  }

  saveDraft(lessonId: string, code: string): Promise<void> {
    return this.kv.set(keys.draft(lessonId), { code, updatedAt: new Date().toISOString() });
  }

  clearDraft(lessonId: string): Promise<void> {
    return this.kv.del(keys.draft(lessonId));
  }

  getScratchpad(): Promise<Scratchpad | undefined> {
    return this.kv.get<Scratchpad>(keys.scratchpad);
  }

  saveScratchpad(value: Scratchpad): Promise<void> {
    return this.kv.set(keys.scratchpad, value);
  }

  async getSettings(): Promise<Settings> {
    return (await this.kv.get<Settings>(keys.settings)) ?? {};
  }

  /** Merges `change` into the stored settings, keeping the other fields. */
  async saveSettings(change: Settings): Promise<void> {
    const current = await this.getSettings();
    await this.kv.set(keys.settings, { ...current, ...change });
  }

  async getLastLessonId(): Promise<string | undefined> {
    return (await this.kv.get<Meta>(keys.meta))?.lastLessonId;
  }

  async setLastLessonId(lessonId: string): Promise<void> {
    const meta = (await this.kv.get<Meta>(keys.meta)) ?? { schemaVersion: 1 };
    await this.kv.set(keys.meta, { ...meta, schemaVersion: 1, lastLessonId: lessonId });
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getVersion = (): number => this.version;

  private changed(): void {
    this.version += 1;
    for (const listener of this.listeners) listener();
  }
}

export const appStore = new AppStore(idbStore);

/** Re-render when any progress changes; read values with appStore.getProgress. */
export function useProgressVersion(): number {
  return useSyncExternalStore(appStore.subscribe, appStore.getVersion);
}
