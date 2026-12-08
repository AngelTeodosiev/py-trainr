# Task: Phase 5 — Content (modules 1–4)

Goal: grow the course from the current handful of lessons to the full MVP: **modules 1–4, about 30–40
lessons**, each one tested, reviewed and available in Bulgarian, English and French. No new features unless
a lesson cannot be built without one (then stop and ask the architect).

Read first: `/CLAUDE.md`, `docs/spec.md` §2–§3, `docs/content-model.md` (all), `docs/glossary.md`,
`docs/backlog.md`, `docs/adr/0003-i18n.md`. Look at 3–4 existing lessons of different check types
(`output`, `function`, `custom`) as the style reference. Do not read the whole repository.

## How we work in this phase (usage economy)

The architect works on a limited usage plan, and this phase is the largest. These rules are binding:

1. **One batch = one branch = one PR**, 5–8 lessons. Never start the next batch before the previous PR is
   merged.
2. **One session per batch.** Start a fresh session (or `/clear`) for each batch. Everything needed to
   continue is in the repo and in this file, not in chat history.
3. **Bulgarian first, then EN and FR.** Within a batch: write language-neutral lesson JSON + Bulgarian
   texts, open the PR as **draft**, and **stop**. The architect reviews the Bulgarian texts with his
   reviewer. After he writes "approved", add EN and FR texts to the same branch, mark the PR ready.
   Do not translate before approval: a rejected text would cost three rewrites.
4. **Run only what changed while working.** Use the content test for the lessons of the current batch
   (add a filter by lesson id or module if it does not exist — small, tested change). Run the full suite
   (unit, content, E2E) once, before marking the PR ready.
5. **Do not re-read files you just wrote.** Do not paste large files into the conversation. Keep
   explanations short; the PR description is the report.
6. No new dependencies in this phase.

## Step 0 — Small fixes before content (own branch `fix/phase-5-prep`, own PR, merge first)

1. **Mobile tabs a11y** (backlog): the Lesson/Code/Result tab panels must be a valid
   `role="tablist"` / `role="tab"` / `role="tabpanel"` structure with correct `aria-controls`,
   `aria-labelledby`, `aria-selected` and roving `tabindex`; arrow keys move between tabs. Lighthouse
   accessibility stays 100. Add a small E2E for keyboard navigation.
2. **Assert messages in `custom` checks** (backlog): today the message of a failed `assert` is English
   only. Decide the smallest clean solution and **ask the architect before implementing** if it needs a
   change in the content model. Suggested direction: the assert message is a **key**
   (`assert x == 3, "msg.x_is_3"`) and the human text lives in the lesson's per-language text file under
   `assertMessages`. Fallback chain: current language → `en` → the raw key. Update schema, docs
   (`content-model.md` §5.4) and the content test (every key used in a lesson must exist in all three
   languages).
3. Update `docs/backlog.md`: close what is done.

## Curriculum plan

Read `content/course.json` first and keep the existing lessons and their ids. Target numbers (adjust by
±2 where pedagogy says so; one core concept per lesson):

| Module | Target | Notes |
|---|---|---|
| 1 First steps | 6–7 | complete what exists |
| 2 Variables and types | 8–9 | variables, assignment, int/float/str/bool, `type()`, conversions, f-strings, common errors |
| 3 Operators and input | 8–9 | arithmetic, `//` `%` `**`, precedence, comparison and logical operators, `input()`, converting input, small calculations |
| 3b Working with text (added by the architect) | 3–4 | placed in module 3 after `input()`, before module 4; see below |
| 4 Conditions and loops | 12–14 | `if`, `else`, `elif`, nested conditions, `for` + `range`, `while`, `break`/`continue`, loops with accumulators, a few mini-tasks that combine ideas; one lesson may use `for` over the letters of a string |

**Working with text (3b)** — the architect asked for it: beginners need it early and the spec had it only
in module 5. Strictly strings, no lists yet:
- `len()`, joining with `+`, repeating with `*`;
- indexing: `word[0]`, `word[-1]`, and `IndexError` on a position that does not exist;
- slicing: `word[1:4]`, `word[:3]`, `word[2:]`;
- common methods: `.upper()`, `.lower()`, `.strip()`, `.replace()`, and the `in` operator.
Do **not** use `.split()`, `.join()` or anything that returns a list; those wait for module 5.
Update `docs/spec.md` §2 (module 3 topics) and `docs/glossary.md` (new terms in BG/EN/FR).

Batches (adjust if the numbers change):

- **A** — finish modules 1 and 2.
- **B** — module 3: operators, comparisons, `input()`.
- **C** — module 3b: working with text.
- **D** — module 4, part 1: conditions.
- **E** — module 4, part 2: loops (including `for` over a string).
- **F** — module 4 capstone: 2–3 small combined tasks (e.g. FizzBuzz-style, guessing-game logic with
  prepared stdin, sum of digits) and a final pass over the whole course for order and consistency.

The architect may change the order or stop after any batch; every batch must leave the course consistent
and deployable.

## Lesson quality rules (every lesson)

Follow `docs/spec.md` §3 and `docs/content-model.md`. In addition:

- **One concept per lesson.** If the task needs a second new idea, split the lesson.
- **The example must not be the answer.** The task must use different values or a different situation than
  the example, and the example code must fail the check (it is already a `mistakes` entry — keep it so).
- Theory is short: a learner should read it in about 2 minutes. Analogy only where it truly helps.
- **Hints:** exactly 2. Hint 1 nudges toward the idea, hint 2 is almost the answer. Neither may contradict
  the `solution`. The solution is the one shown in `solutionExplanation`.
- **Checks:** in modules 1–4 the learner has not met `def` yet (it comes in module 6), so **do not
  require writing functions**. Use `output` checks with several cases (per-case `stdin` for `input()`
  lessons) and `custom` checks where useful. Include an edge case. Use hidden cases where learners could
  hardcode the answer (`print(5)` for "sum of 2 and 3" must fail). Keep output formats precise in the
  task text so a correct answer is never rejected for formatting.
- **`mistakes`:** at least 2 realistic wrong answers per lesson (typical beginner errors: off-by-one,
  forgetting `int()`, `=` instead of `==`, missing `:`, wrong indentation, hardcoded output).
- `starterCode` must fail the check. Provide a minimal skeleton, not a half solution.
- `timeoutMs`: keep the default unless the lesson needs more. Loops must be bounded: no lesson may depend
  on an infinite loop; for `while` lessons use cases that always terminate with the reference solution.
- Money and units: use `€` and metric units. Names and situations should be neutral and everyday.
- No jokes that only work in one language; no references to brands or real people.
- `whyItMatters`: one or two sentences, concrete, not a slogan.

## Language rules

- Bulgarian is the source. Informal «ти». Terms per `docs/glossary.md`; add every new term to the glossary
  **in all three languages in the same commit** as its first use.
- English and French are written from the approved Bulgarian text, not word for word: natural phrasing,
  same meaning, same code. Code, identifiers, string literals in code and Python's own error messages stay
  as they are (English).
- French: OQLF typography, enforced by `npm run validate`. Keep the form of address («tu» or «vous»)
  identical to the existing French lessons and `docs/glossary.md`.
- Titles and module names in `modules.json` for all three languages.

## Per-batch checklist (put it in each PR description)

- [ ] `npm run validate` passes (schemas, French typography, key parity across languages).
- [ ] Content test passes for every lesson of the batch: solution passes, every `mistakes` entry fails,
  `starterCode` fails, example code fails.
- [ ] Each lesson solved once by hand in the real UI by the architect (he tests on the preview or live
  site; list the lesson ids and what to look for in the PR description).
- [ ] Lesson order in `course.json` is logical; no lesson uses a concept taught later.
- [ ] Glossary updated in BG/EN/FR.
- [ ] Full suite green once before "ready"; CI green; PR description lists lessons, check types used,
  new glossary terms, anything doubtful for the reviewer.
- [ ] Bundle size and offline: the new lessons are in the precache; report the size change.

## Acceptance criteria for the whole phase

- [ ] 30–40 lessons in modules 1–4 (including 3b text), all with BG, EN and FR texts.
- [ ] Every lesson tested in CI (solution passes, mistakes fail, starter fails).
- [ ] The whole course works offline after one full visit.
- [ ] Lighthouse accessibility still ≥ 95 on a lesson page.
- [ ] `docs/backlog.md` and `docs/glossary.md` up to date; a short `docs/content-guide.md` (one page)
  describing how to add a lesson, from the rules above, so the architect can add lessons himself.
- [ ] PR for the last batch (F) ends with: course outline (module → lessons), total counts, known weak spots, and
  suggestions before Phase 6.

## Out of scope

New check types, source-aware checks (lesson 3 "commented vs deleted" stays on the backlog), execution
visualizer, modules 5–7, AWS (Phase 6, designed by the architect), any visual redesign.

## Way of working

Branches `feat/phase-5a-…`, `feat/phase-5b-…` and so on; Step 0 on `fix/phase-5-prep`. Small Conventional
Commits. Auto-fix on. The architect merges. If something in the plan is wrong or a lesson cannot be built
cleanly with the current model, stop and ask before inventing a workaround.
