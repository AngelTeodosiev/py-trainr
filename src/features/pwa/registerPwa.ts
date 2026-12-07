// Wires the browser's PWA events into pwaStore. Called once from main.tsx.
import { registerSW } from "virtual:pwa-register";
import { pythonRunner } from "../python/pythonRunner";
import { ensurePyodideCached, isPyodideCached } from "./pyodideCache";
import { pwaStore, type InstallPromptEvent } from "./pwaState";
import { flushPendingSaves } from "../progress/pendingSaves";

export function registerPwa(): void {
  pwaStore.set({
    online: navigator.onLine,
    standalone:
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
  });
  window.addEventListener("online", () => pwaStore.set({ online: true }));
  window.addEventListener("offline", () => pwaStore.set({ online: false }));

  window.addEventListener("beforeinstallprompt", (event) => {
    // Keep Chrome's mini-infobar away; the app shows its own Install button.
    event.preventDefault();
    pwaStore.set({ installPrompt: event as InstallPromptEvent });
  });
  window.addEventListener("appinstalled", () =>
    pwaStore.set({ installPrompt: undefined, standalone: true }),
  );

  if (!("serviceWorker" in navigator)) return;

  const updateSW = registerSW({
    onNeedRefresh() {
      // Never reload on our own: the learner decides, after their code is saved.
      pwaStore.updateFound(async () => {
        await flushPendingSaves();
        await updateSW(true);
      });
    },
    onRegisteredSW(_url, registration) {
      if (registration?.active) pwaStore.set({ shellCached: true });
    },
    onOfflineReady() {
      pwaStore.set({ shellCached: true });
    },
  });

  void cachePython();
}

/** Fills the Pyodide cache once Python has loaded, so the files come from the HTTP cache. */
async function cachePython(): Promise<void> {
  if (!("caches" in window)) return;
  if (await isPyodideCached(caches)) {
    pwaStore.set({ pythonCached: true });
    return;
  }
  await pythonReady();
  pwaStore.set({ pythonCached: await ensurePyodideCached(caches) });
}

function pythonReady(): Promise<void> {
  return new Promise((resolve) => {
    if (pythonRunner.status.status === "ready") return resolve();
    const stop = pythonRunner.onStatus((info) => {
      if (info.status !== "ready") return;
      stop();
      resolve();
    });
  });
}
