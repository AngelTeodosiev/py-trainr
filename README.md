<img src="public/icons/logo-256.png" alt="Py-TrainR logo" width="128" height="128" />

# Py-TrainR

Learn Python from zero to just past OOP with short lessons and small exercises that are checked
automatically. Python runs entirely in your browser (Pyodide in a Web Worker); there is no backend
and no account.

**Status:** Phase 4b, an installable app that works offline: the 10 lessons in Bulgarian, English and
French, a phone layout with Lesson / Code / Result tabs, a read-only example you can run, backup of
your progress to a file, and light and dark themes in the brand colors. Python is cached for offline
use after the first visit.
Live demo: https://angelteodosiev.github.io/py-trainr/

## Run locally

Requirements: Node.js 24 or newer.

```sh
npm install
npm run dev          # http://localhost:5173/py-trainr/
```

Other scripts:

```sh
npm run build        # production build into dist/
npm test             # unit tests (Vitest)
npm run test:e2e     # end-to-end tests in Chromium, Firefox and WebKit
                     # (first run: npx playwright install chromium firefox webkit)
npm run validate     # validate content files
npm run lint         # ESLint + Prettier check
npm run icons        # rebuild public/icons/ from brand/py-trainr-logo.png
```

## How it works

- `src/worker/`: the Pyodide worker, its typed message protocol and the main-thread runner
  (queueing, timeout, restart). See `docs/adr/0001-pyodide-in-worker.md`.
- `src/checks/`: output and return-value comparison.
- `src/features/`: lesson page, editor, results, progress (IndexedDB), navigation, scratchpad.
- `src/i18n/`: i18next setup and the language switcher. Interface strings live in
  `content/i18n/<lang>/ui.json`; terms follow `docs/glossary.md`. See `docs/adr/0003-i18n.md`.
- `content/`: lessons as data (language-neutral JSON plus translated text), JSON Schemas, test fixtures.
  `npm run validate` checks every file; `npm test` runs every lesson in real Python. See
  `docs/adr/0002-lesson-engine.md`.
- `src/features/pwa/`: service worker registration, offline status, update banner, install button.
  See `docs/adr/0004-pwa-and-offline.md`.
- `src/features/backup/`: the Settings page with export and import of all local data.
- `brand/`: the source logo; every icon in `public/icons/` is generated from it.
- `docs/`: product spec, UX, content model, task descriptions.

## License

MIT, see [LICENSE](LICENSE).
