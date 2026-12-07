# Task: Phase 2 — Lesson engine (MVP core)

Goal: turn the proof of concept into a real course engine. Lessons load from JSON, the learner moves
between them, all four check types work, hints unlock gradually, and progress and drafts survive a reload.
Language in this phase (architect's decision): **lesson texts are written in Bulgarian**
(`content/i18n/bg/...`); the **interface stays in English** in `src/strings.ts`. i18next, the language
switcher and EN/FR lesson texts are Phase 3. Still no PWA/offline and no visual design polish (Phase 4).

Read first: `/CLAUDE.md`, `docs/spec.md` §2–§5, `docs/content-model.md` (all), `docs/ux.md` §3, §5, §9,
`docs/adr/0001-pyodide-in-worker.md`.

## Step 0 — Spec updates from Phase 1 (do this first, as its own commit `docs: apply phase 1 findings`)

The architect accepted the four suggestions from PR #1. Apply them to the docs exactly as follows.

1. **Tuple and set return values** — `docs/content-model.md` §5.2. Replace "Compared with `==`; floats with
   tolerance." with:
   > Compared with `==`; floats with tolerance. JSON has no tuple or set, so a case may add
   > `"expectedType": "tuple"` or `"expectedType": "set"` with `expected` written as a JSON array.
   > `tuple`: the actual value must be a `tuple` and `list(actual)` must equal `expected`.
   > `set`: the actual value must be a `set` (or `frozenset`) and equal `set(expected)`.
   > Any other type (objects, `NaN`, ints beyond 2^53) → use a `class` or `custom` check.
   The same `expectedType` is allowed on `class` steps.
2. **Which stdin is used** — `docs/spec.md` §4.2, add:
   > **Run** uses the stdin field under the editor. When a lesson opens, that field is pre-filled with the
   > lesson's `stdin`, and the learner may change it. **Check** always uses the stdin defined in the lesson
   > (or per case), never the field, so results are reproducible.
3. **Timeout scope** — `docs/spec.md` §5.2, change the timeout bullet to:
   > Timeout per lesson (`timeoutMs`, default 2000) covers one whole Run or one whole Check (all cases
   > together), not each case. On expiry: terminate, message, new Worker, code kept.
4. **Pyodide numbering** — `docs/spec.md` §5 (and the Stack section of `CLAUDE.md`), note:
   > Pyodide follows Python's version numbering from the 314.x line (314.x = Python 3.14). The pinned
   > version lives in `src/worker/pyodideVersion.ts`; see ADR 0001.

## Scope

### 1. Content pipeline
- JSON Schemas in `content/schema/` for `course.json`, the language-neutral lesson, the lesson text and
  `ui` strings, matching `docs/content-model.md` (including `expectedType`).
- Add to the language-neutral lesson an optional field `mistakes`: an array of code strings, each a
  typical wrong answer that the check **must reject**. Document it in `docs/content-model.md` §3.
- `npm run validate` (Ajv) validates every file and fails the build on any error.
- A content test (Vitest + Pyodide in Node, or Playwright — your choice, explain it in the PR) that for
  **every** lesson runs: `solution` → all cases pass; each `mistakes` entry → at least one case fails;
  `starterCode` → does not pass.
- A loader that reads `course.json` and lesson files at runtime (lazy per lesson).

### 2. Checks
- Add `class` and `custom` check types as specified in `docs/content-model.md` §5.3–§5.4.
- Add `expectedType` (`tuple`, `set`) to `function` and `class`.
- Multi-case `output` checks with per-case stdin.
- Unit tests for every check type, including failure messages.
- Test-only fixture lessons in `content/fixtures/` (not listed in `course.json`) that exercise `class`,
  `custom`, tuples and sets end to end.

### 3. Lesson page
- Render the lesson text from `content/i18n/bg/lessons/...` (a single constant `LESSON_LANG = "bg"` for now;
  Phase 3 replaces it with the selected language and the `en` fallback). Move the Phase 1 lesson text to `bg`
  as well. Use markdown-it; code blocks highlighted with
  Shiki (load only the Python grammar and the two themes).
- Order: title, theory, analogy (only if present), example (read-only code block + explanation), task,
  then the workspace. `whyItMatters` shows after the lesson is solved.
- Buttons: **Run**, **Check**, **Reset** (with confirmation, restores `starterCode`), **Hint**.
- Hints (see `docs/spec.md` §3, §4.3):
  - The Hint button is disabled until 2 failed Checks; then hint 1, then hint 2.
  - After both hints, a "Show solution" button reveals `solution` and `solutionExplanation`;
    record `solutionViewed: true`.
  - After 2 failed Checks show the non-intrusive "Stuck? See a hint" prompt.
- Plain-language explanation for the most common errors: `SyntaxError`, `IndentationError`, `NameError`,
  `TypeError`, `ValueError`, `ZeroDivisionError`, `IndexError`, `KeyError`, `AttributeError`. Original
  traceback in a collapsible "Technical details". Strings go in `src/strings.ts` for now.

### 4. Navigation
- Course drawer (opened from the ☰ button in the top bar): modules → lessons, each lesson with its status
  icon + text, progress per module (`3 / 12`).
- Previous / Next buttons. Next is highlighted after a pass; `Ctrl/Cmd+Enter` goes to the next lesson after a pass.
- Home: "Continue" opens the last lesson; first visit opens lesson 1.
- URLs per lesson with hash routing (`#/lesson/01-first-steps/01-hello`) so reload and sharing work on Pages.
- All lessons open; the recommended order is the course order.

### 5. Progress and drafts (IndexedDB via `idb-keyval`)
- Keys and values exactly as `docs/spec.md` §5.4.
- `in_progress` on the first Run or Check; `solved` when all cases pass once (stays solved).
- `attempts` = number of Checks; `hintsUsed` = 0–2.
- Draft autosaves (debounced ~500 ms) and restores on reload; Reset clears it.
- Export/import is NOT in this phase (Phase 4).

### 6. Scratchpad
- A "Scratchpad" entry in the drawer: editor + stdin field + Run, no tests. Code and stdin persist.

### 7. First real content (Bulgarian lesson texts in this phase)
Write **10 lessons** covering module 1 and the start of module 2. Proposed list (adjust if needed and say why):

| # | Id | Concept | Check |
|---|---|---|---|
| 1 | `01-first-steps/01-hello` | first program, `print` | output |
| 2 | `01-first-steps/02-print-many` | several `print` calls, order of execution | output |
| 3 | `01-first-steps/03-comments` | comments | output |
| 4 | `01-first-steps/04-strings` | strings, quotes | output |
| 5 | `01-first-steps/05-numbers` | numbers and arithmetic in `print` | output |
| 6 | `01-first-steps/06-errors` | reading an error, fixing a `SyntaxError` | output |
| 7 | `02-variables/01-variables` | variables, assignment | output |
| 8 | `02-variables/02-reassign` | changing a variable's value | output |
| 9 | `02-variables/03-types` | `int`, `float`, `str`, `bool`, `type()` | output |
| 10 | `02-variables/04-convert` | `int()`, `str()`, `float()` conversions | output (with stdin) |

Rules from `docs/content-model.md` §7 apply. Every lesson has a `solution` and at least one `mistakes`
entry. Tone: informal "ти", clear modern Bulgarian; technical terms in English in backticks where that is
the common usage (`print`, `string`), explained in Bulgarian on first use. Code (variable names, strings
printed by the examples) stays in English so the same code works in all three languages later.
The architect reviews the lesson texts in the PR.

## Acceptance criteria

- [ ] Step 0 doc changes are merged as a separate commit.
- [ ] `npm run validate` checks all content against the schemas; an invalid lesson fails CI.
- [ ] Content test: every lesson's `solution` passes, every `mistakes` entry fails, `starterCode` fails.
- [ ] `class`, `custom`, tuple and set checks work (fixture lessons + unit tests).
- [ ] The 10 lessons are reachable from the drawer and with Previous / Next.
- [ ] Reloading the page keeps the current lesson (hash URL), the draft and the progress.
- [ ] Hint is locked until 2 failed Checks; hint 1 → hint 2 → Show solution; `solutionViewed` is recorded.
- [ ] Drawer shows correct status per lesson and progress per module.
- [ ] Common Python errors show a plain-language explanation plus collapsible technical details.
- [ ] Run uses the stdin field (pre-filled from the lesson); Check uses the lesson's stdin.
- [ ] Scratchpad runs code with stdin and keeps it after reload.
- [ ] E2E (Playwright): open lesson 1 → wrong answer twice → hint unlocks → correct answer → solved →
      Next → reload keeps progress. Plus one E2E for the scratchpad.
- [ ] CI green; deployed to Pages after merge.
- [ ] PR description: what was built, decisions taken, known limitations, suggestions before Phase 3.

## Out of scope

i18next, language switcher, Bulgarian/French interface and EN/FR lesson texts (Phase 3); PWA, offline, install, export/import, mobile tabs, keyboard helper bar,
themes and visual design (Phase 4); execution visualizer and "predict the output" (v1.x).

## Way of working

Branch `feat/phase-2-lesson-engine`. Several small commits are welcome; one PR into `main`.
Ask before adding runtime dependencies other than `idb-keyval`, `markdown-it`, `shiki` and `ajv`
(the last one only as a dev dependency, unless runtime validation is needed — then ask).
