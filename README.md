# Py-TrainR

Learn Python from zero to just past OOP with short lessons and small exercises that are checked
automatically. Python runs entirely in your browser (Pyodide in a Web Worker); there is no backend
and no account.

**Status:** Phase 3, three languages: the interface and the 10 lessons in Bulgarian, English and French,
with a language switcher. Hints, progress and drafts saved in the browser, scratchpad.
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
npm run test:e2e     # end-to-end tests (Playwright; first run: npx playwright install chromium)
npm run validate     # validate content files
npm run lint         # ESLint + Prettier check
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
- `docs/`: product spec, UX, content model, task descriptions.

## License

MIT, see [LICENSE](LICENSE).
