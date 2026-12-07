// App-wide PWA state: network, offline readiness, a waiting update and the install prompt.
import { useSyncExternalStore } from "react";

/** Chrome's install prompt event (not in the DOM typings). */
export interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface PwaState {
  online: boolean;
  /** The service worker is active (app shell and course precached). */
  shellCached: boolean;
  /** The pinned Pyodide files are in the cache. */
  pythonCached: boolean;
  /** A new version is installed and waits for "Reload". */
  updateWaiting: boolean;
  /** The browser offered installation (Chrome, Edge, Android). */
  installPrompt?: InstallPromptEvent;
  /** The app already runs as an installed app. */
  standalone: boolean;
}

type Listener = () => void;

export class PwaStore {
  private state: PwaState;
  private readonly listeners = new Set<Listener>();
  private applyUpdate: (() => Promise<void>) | undefined;

  constructor(initial: Partial<PwaState> = {}) {
    this.state = {
      online: true,
      shellCached: false,
      pythonCached: false,
      updateWaiting: false,
      standalone: false,
      ...initial,
    };
  }

  get = (): PwaState => this.state;

  set(change: Partial<PwaState>): void {
    this.state = { ...this.state, ...change };
    for (const listener of this.listeners) listener();
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Ready offline = the app shell and Python are both cached. */
  get readyOffline(): boolean {
    return this.state.shellCached && this.state.pythonCached;
  }

  /** Called by the service worker registration when a new version is waiting. */
  updateFound(apply: () => Promise<void>): void {
    this.applyUpdate = apply;
    this.set({ updateWaiting: true });
  }

  /** Activates the waiting version; the page reloads once it takes control. */
  async reload(): Promise<void> {
    await this.applyUpdate?.();
  }

  async install(): Promise<boolean> {
    const prompt = this.state.installPrompt;
    if (!prompt) return false;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    // A prompt can be used only once.
    this.set({ installPrompt: undefined });
    return outcome === "accepted";
  }
}

export const pwaStore = new PwaStore();

export function usePwa(): PwaState {
  return useSyncExternalStore(pwaStore.subscribe, pwaStore.get);
}

/** iPhone and iPad (iPadOS reports itself as a Mac with touch). */
export function isIos(userAgent: string, maxTouchPoints: number): boolean {
  return /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}
