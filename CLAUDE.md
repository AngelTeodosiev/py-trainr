# CLAUDE.md â€” Py-TrainR

Instructions for Claude Code. Read this file at the start of every session.
Detailed specs live in `docs/`. Open them only when the current task needs them.

## What this project is

Py-TrainR is an installable, offline-capable PWA that teaches Python from zero to just past OOP
through short lessons and small in-browser exercises with automatic checks.
Python runs entirely in the browser (Pyodide in a Web Worker). There is no backend.
Purpose: personal use, a few colleagues, and a public portfolio project.

It is NOT an IDE, NOT for multi-file projects, and has NO accounts, chat, AI assistant or social features.

## Roles

- **Architect / owner (the user):** decides scope and design, accepts each phase.
- **Claude Code:** writes code, tests, lessons and translations; explains every non-trivial change.
- The architect reviews at the **end of each phase**, not every PR.
- If a task conflicts with this file or `docs/`, stop and ask. Do not silently change a decision below.

## Decisions (binding)

| Topic | Decision |
|---|---|
| Name | Py-TrainR |
| Repo | Public, `github.com/AngelTeodosiev/py-trainr`, MIT license |
| Code language | English for identifiers, comments, README, commits |
| Hosting | GitHub Pages for v1; AWS S3 + CloudFront later |
| UI / lesson languages | `bg`, `en`, `fr` from v1; fallback to `en` |
| Execution visualizer | NOT in MVP. v1.x, after a separate spike |
| Progress states | 3: `not_started` / `in_progress` / `solved` |
| "Solved" | All tests pass. If the solution was revealed, record `solutionViewed: true`; still solved |
| Hints | 2 per lesson, unlocked after 2 failed attempts; full solution is the last resort |
| Analogies | Only where they genuinely help; optional field |
| Lesson tone | Informal "you" (BG: "Ñ‚Ð¸") |
| MVP content | Modules 1â€“4, about 30â€“40 lessons |
| Output comparison | Ignore trailing whitespace per line and trailing blank lines; float tolerance 1e-9 |
| `input()` in scratchpad | stdin text field under the editor |
| Hidden tests | Allowed; they are not secret in a client app â€” never treat them as security |
| Lesson access | All lessons open; recommended order shown |
| Theme | Follows system (`prefers-color-scheme`) with a manual toggle |
| Browsers | Latest Chrome, Edge, Firefox, Safari; Android and iPhone from the last 4â€“5 years |

## Stack

- TypeScript (strict), React 18+, Vite
- Pyodide (pinned version, loaded from CDN) inside a **Web Worker**. Pyodide follows Python's version
  numbering from the 314.x line (314.x = Python 3.14); the pinned version lives in
  `src/worker/pyodideVersion.ts` (see ADR 0001)
- CodeMirror 6 (Python mode)
- IndexedDB via `idb-keyval`
- i18next + react-i18next
- markdown-it + Shiki for lesson text
- vite-plugin-pwa (Workbox)
- Vitest (unit), Playwright (E2E), GitHub Actions (CI + deploy to Pages)

Do not add other runtime dependencies without asking the architect.

## Architecture rules

- **Never run user code on the main thread.** All Python runs in the Pyodide Worker.
- UI â†” Worker messages are typed (`src/worker/protocol.ts`); each has `type`, `requestId`, payload.
- Timeout: the main thread starts a timer of `lesson.timeoutMs` (default 2000). On expiry: `worker.terminate()`,
  show a localized message, create a new Worker, keep the user's code.
- Redirect `sys.stdout` / `sys.stderr` to buffers; feed `stdin` from the lesson JSON or the scratchpad field.
- Check types: `output`, `function`, `class`, `custom`.
- Content is data, not code: adding a lesson or a translation must never require changing `src/`.
- Every lesson JSON is validated against `content/schema/*.schema.json` in CI. Invalid content fails the build.
- Show a clear "Preparing Pythonâ€¦" state while Pyodide loads; reading and typing stay available.

## Repo layout

```
content/
  course.json                     # module and lesson order
  schema/                         # JSON Schemas
  lessons/<module>/<lesson>.json  # language-neutral: starterCode, check, stdin, timeoutMs, solution, mistakes
  fixtures/<name>.json            # test-only lessons (not in course.json)
  i18n/<lang>/lessons/...         # title, theory, analogy?, example, task, hints[2], solutionExplanation
  i18n/<lang>/ui.json             # interface strings
  i18n/<lang>/modules.json        # module titles
src/
  worker/                         # Pyodide worker + protocol
  features/                       # lesson, editor, results, progress, settings
docs/                             # spec, UX, content model, tasks, backlog, glossary
```

## Commands

```
npm install
npm run dev          # local dev server
npm run build        # production build (runs the typecheck first)
npm run preview      # serve the production build
npm run typecheck    # tsc, no emit
npm test             # Vitest, incl. the content test (every lesson in real Python via Pyodide in Node)
npm run test:e2e     # Playwright
npm run validate     # validate content against JSON Schemas
npm run lint         # ESLint + Prettier check
npm run format       # Prettier write
npm run icons        # rebuild public/icons/ from brand/py-trainr-logo.png (sharp)
```

Keep these scripts working. If you add or rename one, update this section.

## Way of working

- One task = one file in `docs/tasks/`. Work only on the task you were given.
- Branch from `main`: `feat/...`, `fix/...`, `content/...`, `docs/...`.
- Conventional Commits: `feat:`, `fix:`, `content:`, `docs:`, `test:`, `chore:`.
- Every feature ships with tests. CI must be green before merge.
- Record important technical decisions as short ADRs in `docs/adr/NNNN-title.md`.
- Ask before: new dependencies, changes to the lesson schema, anything contradicting the decisions above.

## Definition of done

- Works in the deployed GitHub Pages build, not only locally.
- Tests exist and CI is green.
- Works on desktop and on a phone-sized viewport.
- Strings are in all three languages (`bg`, `en`, `fr`).
- You can explain in two sentences what changed and why.

## Where to find details

- `docs/spec.md` â€” full product and technical specification
- `docs/ux.md` â€” UX, layout, colors, typography, states, accessibility
- `docs/content-model.md` â€” how to write a lesson, check types, examples
- `docs/tasks/` â€” the current task and its acceptance criteria
