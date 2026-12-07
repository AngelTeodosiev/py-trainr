# Task: Phase 3 — Three languages (BG / EN / FR)

Goal: the whole app works in Bulgarian, English and French. The learner picks a language, the choice is
remembered, and the interface, lesson texts, test labels and error explanations all follow it.
No new features beyond language. Design, PWA and mobile work stay in Phase 4.

Read first: `/CLAUDE.md`, `docs/spec.md` §5.6, `docs/content-model.md` §1, §4, §7,
`docs/adr/0002-lesson-engine.md`.

## Step 0 — Decisions from Phase 2 (own commit `docs: apply phase 2 findings`)

The architect decided on the PR #2 suggestions:

1. **Engine case labels** ("Test 1 (input: …)", "Hidden test 3", "All tests passed", …) become i18n keys
   together with the other UI strings. The engine returns data (index, stdin, hidden flag); the UI formats it.
2. **Module titles are content, not UI.** They move to `content/i18n/<lang>/modules.json`
   (`{ "01-first-steps": "Първи стъпки", … }`). `course.json` keeps only ids and order. Update
   `docs/content-model.md` §1–§2 and the schemas.
3. **Source-aware checks** (to require a variable, or a commented-out line) are **not** in this phase.
   Record them in a new `docs/backlog.md` (see below).
4. Create `docs/backlog.md` with these items found during acceptance testing of Phase 2, each with one
   line of context and the target phase:
   - Learners copy the read-only **example** instead of solving the **task** (seen twice: lessons 2 and 10).
     Phase 4: visually separate the example ("Example — read only"), keep the task next to the editor,
     consider a "▶ Run example" button.
   - Source-aware checks for lessons where *how* matters (variables, comments). After Phase 4.
   - Bundle size ~1.1 MB because of Shiki and markdown-it. Phase 4: code-splitting.
   - Shiki dark theme loaded but not active. Phase 4: themes.
   - E2E only in Chromium. Phase 4: add Firefox and WebKit.

## Scope

### 1. i18n setup
- Add `i18next` and `react-i18next` (approved runtime dependencies).
- Move every string from `src/strings.ts` to `content/i18n/<lang>/ui.json` for `bg`, `en`, `fr`,
  including button labels, statuses, hint texts, the 9 error explanations and the engine case labels.
  Delete `src/strings.ts`. No hard-coded user-facing text may remain in `src/` (add a lint rule or a test
  that fails on it, your choice — explain it in the PR).
- Validate every `ui.json` against `ui.schema.json`. `validate` fails if `bg` or `en` misses a key that
  the other has; a missing `fr` key is a warning (falls back to `en`).
- Plurals and interpolation through i18next (e.g. "2 of 3 tests failed", "Lesson 2 of 6", "3 / 12").

### 2. Language choice
- Order: saved setting → browser language (`bg`, `fr`, otherwise `en`) → `en`.
- Switcher `BG | EN | FR` in the top bar. Switching changes everything at once, without a reload, and
  keeps the current lesson, the editor content and the results panel.
- Save the choice in `settings.language` (spec §5.4).
- Set `<html lang>` and the document title on every switch.

### 3. Lesson texts in three languages
- Translate the 10 lessons, the module titles and the fixture texts from Bulgarian (the source) into
  English and French.
- Lesson text fallback: selected language → `en` → `bg`. `validate`: `bg` is required for every lesson;
  missing `en` fails the build; missing `fr` is a warning.
- Translation rules:
  - Same meaning, structure, examples and hints. **Code never changes** between languages.
  - Informal address: EN "you", FR "tu".
  - Prices stay in euro (`12 €`); FR uses its own number style in prose (`10,5`) but code and expected
    output stay as Python prints them (`10.5`).
  - Technical terms: follow the glossary below; explain a term in the language of the lesson on first use.
- Create `docs/glossary.md`: a table of the course terms in BG / EN / FR (variable, string, assignment,
  concatenation, integer, float, boolean, function call, comment, syntax error, …). Use it for every
  translation from now on.

### 4. Python's own messages
- Python's error names and messages (`SyntaxError: '(' was never closed`) stay in English, exactly as
  Python prints them. Only our plain-language explanation is translated. Say so once in the UI
  (an i18n string near the technical details), so learners know why part of the text is English.

### 5. Tests
- Unit: every `ui.json` has the same keys as `en` (or is reported); interpolation and plurals render
  in all three languages.
- E2E:
  - switch BG → EN → FR on a lesson: UI, lesson text, module titles and test labels change;
    editor content and progress stay;
  - reload keeps the chosen language;
  - a browser with `fr-CA` opens in French, with `de-DE` in English;
  - a fixture with no `fr` text falls back to `en`.

## Acceptance criteria

- [ ] Step 0 doc changes and `docs/backlog.md` are in a separate commit.
- [ ] No user-facing string is hard-coded in `src/` (enforced by a test or lint rule).
- [ ] `ui.json` for `bg`, `en`, `fr` validated; missing `bg`/`en` keys fail CI, missing `fr` keys warn.
- [ ] Language switcher works without reload and keeps lesson, code and results.
- [ ] The choice survives reload; first visit follows the browser language.
- [ ] All 10 lessons and module titles exist in BG, EN and FR; fallback works.
- [ ] Engine labels and error explanations are translated; Python's messages stay original.
- [ ] `docs/glossary.md` exists and the translations follow it.
- [ ] Content test still passes (code and checks unchanged).
- [ ] E2E tests above pass; CI green; deployed after merge.
- [ ] PR description: what was built, decisions, known limitations, suggestions before Phase 4.

## Review by the architect

The architect will read the **French** texts of at least lessons 1, 5 and 10 and the French UI. List in
the PR any term where you were unsure of the best French or English wording.

## Out of scope

Visual design, themes, mobile layout, PWA/offline, export/import (Phase 4); new lessons (Phase 5);
source-aware checks (backlog).

## Way of working

Branch `feat/phase-3-i18n`. Small Conventional Commits; one PR into `main`. Auto-fix on.
