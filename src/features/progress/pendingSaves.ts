// Lets the app make sure every edit is stored before it reloads (for example to apply an update).
// Debounced savers register a flush function; storage writes register their promise.

const flushers = new Set<() => void>();
const writes = new Set<Promise<unknown>>();

/** Registers a function that starts any save still waiting for its debounce delay. */
export function registerFlusher(flush: () => void): () => void {
  flushers.add(flush);
  return () => flushers.delete(flush);
}

/** Tracks a storage write until it settles. */
export function trackWrite<T>(write: Promise<T>): Promise<T> {
  writes.add(write);
  void write.finally(() => writes.delete(write)).catch(() => undefined);
  return write;
}

/** Starts every debounced save and waits until all storage writes have settled. */
export async function flushPendingSaves(): Promise<void> {
  for (const flush of flushers) flush();
  await Promise.allSettled([...writes]);
}
