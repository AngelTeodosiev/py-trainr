# Py-TrainR — Product and Technical Specification

Status: approved for MVP (v1). Binding decisions are summarized in `/CLAUDE.md`; this file has the detail.

## 1. Product

Py-TrainR is a client-only, installable PWA that teaches Python from the first line of code to just past
the basics of OOP. Each lesson is a short learning loop:

**understand → see an example → try → check → move on**

No installation, no account. Python runs in the browser via Pyodide (WebAssembly) inside a Web Worker.
Progress and drafts are stored locally in IndexedDB. Works offline after the first load.

### Goals

- Take a beginner from zero to solving small tasks on their own.
- Learn by doing: every lesson ends with code the learner writes and the app checks.
- Feedback that explains: Expected vs Actual, readable errors, gradual hints.
- Offline and mobile-friendly.
- Three languages (BG, EN, FR) with one codebase.
- A clean public portfolio repo with a live demo and documented architecture.

### Out of scope

- A full IDE, multi-file projects, package management (learners use PyCharm for that).
- Backend, accounts, cloud sync (possible v3, needs its own spec).
- Social features, forums, AI chat.
- Advanced Python (async, frameworks).

## 2. Curriculum

7 modules. MVP ships modules 1–4 (about 30–40 lessons). One core concept per lesson.

| # | Module | Topics |
|---|---|---|
| 1 | First steps | What Python is; first program; `print()`; comments; running code |
| 2 | Variables and types | Variables; assignment; `int`, `float`, `str`, `bool`; `type()`; conversions |
| 3 | Operators, input and text | Arithmetic and logical operators; `input()`; converting input; calculations; strings: `len()`, repetition with `*`, indexing, slicing, `.upper()` `.lower()` `.strip()` `.replace()`, `in` |
| 4 | Conditions and loops | `if/elif/else`; comparisons; `for`; `while`; `break/continue` |
| 5 | Collections | `list`, `tuple`, `dict`, `set`; indexing; iteration; common operations |
| 6 | Functions and modules | `def`; parameters; `return`; scope; `import`; standard library |
| 7 | OOP basics | Classes; objects; attributes; methods; `__init__`; `self` |

Lesson order lives in `content/course.json` and can change without code changes.

## 3. Lesson structure (pedagogy)

| Part | Rule |
|---|---|
| Theory | 3–6 sentences: what it is, what it does, when to use it |
| Analogy | Optional. Only where it builds a useful mental model |
| Example | Short, runnable, with the key lines explained |
| Task | One clear task in the editor |
| Check | Automatic tests, Expected / Actual |
| Hints | Exactly 2, unlocked after 2 failed attempts |
| Solution | Last resort, after both hints; viewing it is recorded |
| Why it matters | One line: where this is used in real software |

New terms are explained in plain words first, then named precisely.

## 4. Functional requirements (MVP)

### 4.1 Navigation
- Continue from the last lesson, or start from lesson 1.
- Course tree: modules → lessons, with a status per lesson and progress per module.
- All lessons are open; the recommended order is shown.
- Scratchpad: free practice with no task, with a stdin field.
- Settings: language, theme, editor font size, export/import.

### 4.2 Lesson and editor
- CodeMirror 6 with Python highlighting and line numbers.
- Buttons: **Run**, **Check**, **Reset**, **Hint**.
- Run executes and shows stdout/stderr. Check runs the tests.
- Draft autosaves; Reset restores the starter code (with confirmation).
- A lesson shows the stdin field under the editor only if the lesson has a non-empty `stdin` or the code in the editor calls `input(`; the scratchpad always shows it. **Run** uses that field. When a lesson opens, that field is pre-filled with the
  lesson's `stdin`, and the learner may change it. **Check** always uses the stdin defined in the lesson
  (or per case), never the field, so results are reproducible.

### 4.3 Feedback
- Separate syntax errors, runtime errors and failed tests.
- Per test: input, Expected, Actual, pass/fail with icon and text (not color alone).
- Common Python errors get a plain-language explanation in the UI language; the original traceback is
  available in a collapsible "technical details".
- After 2 failed checks: a non-intrusive "Stuck? See a hint" prompt.

### 4.4 Progress and backup
- Per lesson: `status` (`not_started` | `in_progress` | `solved`), `attempts`, `failedChecks`,
  `hintsUsed`, `solutionViewed`, `updatedAt`.
- `in_progress` starts on the first Run or Check. `solved` = all tests passed once.
- `attempts` counts every Check; `failedChecks` counts Checks that did not pass. Hints unlock when
  `failedChecks ≥ 2`.
- Export all local data to JSON; import with version and structure check and confirmation before overwrite.
- Warn that the browser (especially iOS Safari) may clear local data; recommend export.

## 5. Architecture

```
Main thread (React)
  Lesson viewer · Editor · Results · Navigation · Settings
  State & storage (IndexedDB, i18next)
        │  typed postMessage
        ▼
Pyodide Web Worker
  Runtime · stdin/stdout/stderr redirect · test harness
```

Pyodide follows Python's version numbering from the 314.x line (314.x = Python 3.14). The pinned
version lives in `src/worker/pyodideVersion.ts`; see ADR 0001.

### 5.1 Worker protocol

```ts
type WorkerRequest =
  | { type: "INIT"; requestId: string }
  | { type: "RUN"; requestId: string; code: string; stdin?: string }
  | { type: "CHECK"; requestId: string; code: string; check: CheckConfig; stdin?: string };

type WorkerResponse =
  | { type: "LOADING"; requestId: string; progress?: number }
  | { type: "READY"; requestId: string }
  | { type: "RESULT"; requestId: string; result: RunResult | CheckResult }
  | { type: "ERROR"; requestId: string; message: string };

interface RunResult {
  stdout: string;
  stderr: string;
  error?: { kind: "syntax" | "runtime"; name: string; message: string; line?: number; traceback: string };
  durationMs: number;
}

interface CheckResult extends RunResult {
  passed: boolean;
  cases: { label: string; expected: string; actual: string; passed: boolean; hidden: boolean }[];
}
```

The visualizer's `TRACE` messages are reserved for v1.x and must not be implemented in MVP.

### 5.2 Execution rules
- Worker starts loading Pyodide as soon as the app opens.
- If the user presses Run before Pyodide is ready, show "Preparing Python…" and run automatically when ready.
- Each run uses a fresh namespace (no leftover variables between runs).
- Timeout per lesson (`timeoutMs`, default 2000) covers one whole Run or one whole Check (all cases
  together), not each case. On expiry: terminate, message, new Worker, code kept.
- Limits: code size 20 KB, captured output 64 KB (truncate with a note).

### 5.3 Security note
A Web Worker prevents UI freezes; it is not a security sandbox. No secrets in the client. No user code on a
server. Hidden tests are visible to anyone who inspects the bundle — that is accepted.

### 5.4 Storage (IndexedDB keys)

| Key | Value |
|---|---|
| `progress:{lessonId}` | status, attempts, failedChecks, hintsUsed, solutionViewed, updatedAt |
| `draft:{lessonId}` | code, updatedAt |
| `scratchpad` | code, stdin |
| `settings` | language, theme (`system` \| `light` \| `dark`), editorFontSize, iosBackupTipDismissed |
| `meta` | schemaVersion, lastLessonId |

Export file: `{ "app": "py-trainr", "schemaVersion": 1, "exportedAt": "...", "data": { ... } }`.

### 5.5 PWA
- Manifest + service worker via vite-plugin-pwa; icons generated from `brand/` by `npm run icons`.
- CacheFirst for hashed assets and the pinned Pyodide files. Course content is bundled into hashed
  chunks, so it is precached with the app and updated with it (not StaleWhileRevalidate; see ADR 0004).
- Visible offline status and "ready offline" indicator.
- A new version is applied only when the learner presses Reload in the update banner, after pending
  saves are written.

### 5.6 i18n
- UI strings: `content/i18n/<lang>/ui.json`. Module titles: `content/i18n/<lang>/modules.json`.
  Lesson text: `content/i18n/<lang>/lessons/...`.
- Language detection: saved setting → browser language (`bg`/`fr`/`en`) → `en`.
- Engine case labels (e.g. "Test 1 (input: …)") are UI strings: the engine returns data (index, stdin,
  hidden flag) and the UI formats it in the selected language.
- `bg` and `en` are required: a missing key, title or lesson text fails CI. A missing `fr` one is a
  warning and falls back to `en` (lesson text: selected → `en` → `bg`).
- Python's own error names and messages stay in English, exactly as Python prints them; only our
  plain-language explanation is translated.
- Translations follow `docs/glossary.md`.

## 6. Non-functional requirements

| Area | Target |
|---|---|
| First UI load | < 2 s on a normal connection |
| Pyodide ready | < 10 s first time, measured and shown |
| Repeat load from cache | < 2 s |
| Typical task run + check | < 1 s after init |
| Lighthouse | ≥ 90 for PWA-related checks and Accessibility |
| Accessibility | WCAG 2.1 AA |
| Offline | Course and execution work offline after first full load |

## 7. Testing

- Unit (Vitest): content validators, output normalization, progress logic, export/import.
- Worker tests: run, stdout/stderr, stdin, each check type, timeout + recovery.
- E2E (Playwright): open lesson → edit → Run → Check fail → hint → Check pass → next lesson; mobile tabs;
  language switch; offline after cache.
- CI: lint, typecheck, `npm run validate`, unit, E2E, build, deploy to Pages on `main`.

## 8. Versions

| Version | Contents |
|---|---|
| MVP / v1 | Modules 1–4; lesson engine; editor; Pyodide worker; 4 check types; hints; progress; export/import; BG/EN/FR; PWA; light/dark |
| v1.x | Execution visualizer (after spike); "predict the output"; glossary; modules 5–7 |
| v2 | Mastery levels, applied tasks, richer mobile practice |
| v3 | Accounts and sync, only if needed; separate spec |

## 9. Phases

| Phase | Result | Acceptance |
|---|---|---|
| 1. Proof of concept | Vite app, Pyodide in Worker, Run, stdin, timeout, one lesson checked, deployed to Pages | See `docs/tasks/phase-1.md` |
| 2. MVP core | Lesson engine from JSON, navigation, 4 check types, hints, progress | 10 module-1 lessons pass E2E; progress survives reload |
| 3. Languages | i18next, switcher, BG/EN/FR for UI and the 10 lessons | Switch without reload; fallback works |
| 4. PWA and UX | Offline, install, mobile tabs, keyboard helper bar, themes, export/import | Installs on Android and iOS; lesson solvable in airplane mode |
| 5. Content | Modules 1–4 complete (30–40 lessons) | Every lesson solved by a human; tests accept the reference solution and reject a typical mistake |
| 6. Portfolio | README with screenshots and architecture, ADRs, live demo | A stranger runs it locally from the README in < 10 min |
