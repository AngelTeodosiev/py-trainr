# Py-TrainR

Learn Python from zero to just past OOP with short lessons and small exercises that are checked
automatically. Python runs entirely in your browser (Pyodide in a Web Worker); there is no backend
and no account.

**Status:** Phase 1, proof of concept: one lesson, Run and Check, timeouts.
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
- `content/`: lessons as data (language-neutral JSON plus translated text).
- `docs/`: product spec, UX, content model, task descriptions.

## License

MIT, see [LICENSE](LICENSE).
