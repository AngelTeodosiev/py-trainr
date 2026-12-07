# ADR 0004: PWA and offline

Status: accepted (Phase 4a)

## Context

Py-TrainR must install on phones and computers and work offline after the first full visit
(spec §5.5, §6): a lesson must open, run and be checked in airplane mode. The app has no backend;
GitHub Pages serves it from `/py-trainr/`. Python is Pyodide, loaded from the jsDelivr CDN (ADR 0001).

## Decision

**Service worker by `vite-plugin-pwa` (Workbox), `registerType: "prompt"`.**

| What | How it is cached | Size |
|---|---|---|
| App shell: HTML, JS, CSS, web app manifest | Precache (CacheFirst, hashed names) | ≈ 1.2 MB |
| Course content (lessons and translations) | Precache: it is bundled into hashed JS chunks | ≈ 70 KB |
| Fonts: IBM Plex Sans and Mono, 400 and 600, latin + latin-ext + cyrillic (`woff2`) | Precache | ≈ 180 KB |
| Icons and favicons (`public/icons/`) | Precache | ≈ 250 KB |
| Pyodide 314.0.8: `pyodide.mjs`, `pyodide.asm.mjs`, `pyodide.asm.wasm`, `python_stdlib.zip`, `pyodide-lock.json` | Runtime cache `pyodide-314.0.8`, CacheFirst | ≈ 12.9 MB |

Sizes are uncompressed, from the build of this ADR. The whole offline copy is about 14.5 MB, almost all of
it Python.

**Pyodide stays on the CDN** (ADR 0001 is unchanged). The release is pinned and its URLs never change,
so CacheFirst is safe. On the very first visit the page is not yet controlled by the service worker,
so Pyodide's own requests bypass it. `src/features/pwa/pyodideCache.ts` therefore fills the same cache
from the page once Python has loaded; the files then come from the browser's HTTP cache, not a second
download. A new Pyodide version gets a new cache name, and the old cache is deleted.

**Course content is precached, not StaleWhileRevalidate.** This differs from the first version of
spec §5.5. Lessons are not fetched as JSON files at run time: `import.meta.glob` bundles them into
hashed JS chunks, so they are versioned with the app. New or changed lessons arrive with a new app
version, through the update banner below. Spec §5.5 is updated to match.

**Status in the top bar.** "Ready offline" appears once the service worker is active (the precache is
complete) and every Pyodide file is in the cache. Without a network an "Offline" badge appears; if Python
was never cached, screen readers also hear that Python is not available offline yet.

**Updates never reload on their own.** When a new version is installed and waiting, a banner says
"New version available" with a **Reload** button. Reload first starts every debounced save and waits for
all IndexedDB writes (`src/features/progress/pendingSaves.ts`), then activates the new service worker,
which reloads the page. Code typed a moment before is therefore kept.

**Install.** The browser's `beforeinstallprompt` is kept and shown as an "Install the app" button on the
home page and in Settings. iOS has no install prompt, so there the same place shows "Share → Add to Home
Screen". The manifest has `display: standalone`, start URL and scope `/py-trainr/`, theme and background
`#001B3D`, icons 192 and 512 (`any`) and a maskable 512.

**Icons** are generated from `brand/py-trainr-logo.png` by `npm run icons` (`scripts/icons.mjs`, sharp).
The maskable icon's scale is computed, not fixed: the script finds the logo pixel furthest from the
centre and shrinks the logo until it lies inside the 40 % safe-zone radius. For the current logo that is
60.9 %; the task suggested about 80 %, which would let Android's circle crop cut the "R" and the corners.

## Consequences

- After one full visit the course works in airplane mode. Playwright checks it in Chromium and Firefox
  (`e2e/pwa.spec.ts`); Playwright's WebKit has no service workers, so Safari is checked by hand.
- The first visit downloads about 14.5 MB; later visits load from the cache.
- A content fix needs a deploy and the learner's click on Reload; nobody sees half-updated lessons.
- The update banner is covered by unit tests (`src/features/pwa/pwa.test.ts`). An end-to-end test was
  tried and dropped: Playwright cannot intercept the browser's own request for a new `sw.js`, so a
  "new deploy" cannot be simulated reliably. It is checked by hand after each deploy.
- `npm audit` reports moderate issues in `glob` and `minimatch` used by `workbox-build` at build time.
  They do not reach the shipped app; there is no fix without downgrading `vite-plugin-pwa`.
