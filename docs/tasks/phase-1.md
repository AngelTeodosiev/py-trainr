# Task: Phase 1 — Proof of concept

Goal: prove the riskiest part works end to end. Pyodide runs in a Web Worker, user code is executed and
checked, endless loops are stopped, and the app is live on GitHub Pages.
Keep the UI plain. No design polish, no i18n library, no PWA, no IndexedDB in this phase.

Read first: `/CLAUDE.md`, `docs/spec.md` sections 5.1–5.3, `docs/content-model.md` sections 3, 5.1, 5.2, 6.

## Scope

1. **Scaffold**
   - Vite + React + TypeScript (strict). ESLint + Prettier.
   - Scripts from `CLAUDE.md` (`dev`, `build`, `test`, `test:e2e`, `validate`, `lint`); stub any that are not
     meaningful yet, but they must exit successfully.
   - MIT `LICENSE`, short `README.md` (what it is, how to run).

2. **Pyodide worker** (`src/worker/`)
   - Typed protocol in `protocol.ts` matching `docs/spec.md` 5.1 (`INIT`, `RUN`, `CHECK`; `LOADING`, `READY`,
     `RESULT`, `ERROR`).
   - Pin a Pyodide version from the CDN; record it in an ADR (`docs/adr/0001-pyodide-in-worker.md`).
   - Start loading on app open. Fresh namespace per run.
   - Capture stdout/stderr; feed `stdin` to `input()`.
   - Distinguish syntax errors from runtime errors; return line number when available.

3. **Runner service** (`src/worker/runner.ts`, main thread)
   - Promise-based API: `run(code, stdin?)`, `check(code, check, stdin?)`.
   - Timeout watchdog (default 2000 ms): terminate, reject with a timeout error, spawn a fresh worker.
   - If called before READY, queue and run when ready.

4. **Checks**: implement `output` (with the normalization in content-model §6) and `function`.
   `class` and `custom` are Phase 2.

5. **One lesson, hard-coded loading is fine**
   - `content/lessons/06-functions/03-return.json` from `docs/content-model.md` §3.
   - Page: task text, a CodeMirror 6 editor with starter code, buttons Run and Check, stdin field,
     output panel, per-case Expected / Actual / pass-fail.
   - Python status indicator: Preparing… / Ready.

6. **CI/CD**
   - GitHub Actions: install, lint, typecheck, unit tests, build, deploy to GitHub Pages on push to `main`.
   - Vite `base` set correctly for `/py-trainr/`.

## Acceptance criteria

- [ ] Live URL on GitHub Pages loads the page.
- [ ] `print("hi")` → Run shows `hi`.
- [ ] `name = input(); print("Hello, " + name)` with stdin `Ana` shows `Hello, Ana`.
- [ ] Correct `sq` → Check shows all cases passed.
- [ ] `def sq(x): return x * 2` → Check shows a failing case with Expected 9 / Actual 6.
- [ ] `print(` → reported as a syntax error with line number, not a crash.
- [ ] `1/0` → reported as a runtime error (`ZeroDivisionError`).
- [ ] `while True: pass` → stops after ~2 s with a timeout message; the UI never freezes; the next Run works.
- [ ] Variables from one run do not exist in the next run.
- [ ] Unit tests cover output normalization and the `function` check; one Playwright test covers
      edit → Run → Check pass.
- [ ] CI is green.
- [ ] Measured and written in the PR description: time to Pyodide READY on first load and on reload,
      and run + check time for the `sq` lesson.

## Out of scope for this phase

i18n, multiple lessons and navigation, IndexedDB, PWA/offline, hints, themes, mobile layout, visual design.

## Deliverable

One PR (or a short series) into `main`, with a summary: what was built, the measurements above,
known limitations, and anything that should change in the spec before Phase 2.
