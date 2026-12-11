# How to add a lesson

A one-page checklist for adding a lesson without touching `src/`. The full reference is
`docs/content-model.md`; the terms are in `docs/glossary.md`.

## 1. Pick the place

- Choose the module and the position in `content/course.json`. A lesson may only use what earlier lessons
  taught. Modules 1–4 never require `def` (functions come in module 6).
- The id is `<module>/<NN-slug>`, for example `04-conditions-loops/13-fizzbuzz`. Do not rename or reuse
  the id of a published lesson: progress is stored by id.
- A new module also needs its title in `content/i18n/<lang>/modules.json` for `bg`, `en` and `fr`.

## 2. Write the language-neutral file

`content/lessons/<module>/<NN-slug>.json` holds everything that is the same in every language:

- `concept`: one core idea, in English, a few words.
- `starterCode`: a minimal skeleton with a short English comment. It must fail the check.
- `stdin`: what the editor's input field starts with, if the lesson uses `input()`.
- `check`: in modules 1–4 use `output` with several `cases`, each with its own `stdin` and `expected`.
  Add an edge case and `"hidden": true` cases, so that printing the expected text by hand fails.
  Write `expected` exactly as Python prints it; trailing spaces and trailing blank lines are ignored.
- `solution`: the answer shown last; it must pass every case.
- `mistakes`: at least two realistic wrong answers (off by one, a missing `int()`, the wrong order of
  conditions, hardcoded output). Put the example code here too, so that copying the example fails.
- Loops must always end. With `input()`, a loop that reads too far stops with `EOFError` instead of
  hanging, but no case may depend on that.

## 3. Write the texts, Bulgarian first

`content/i18n/bg/lessons/<module>/<NN-slug>.json`: `title`, `theory` (3–6 sentences, about two minutes of
reading), `analogy` (only if it truly helps), `example` (`code` and `explanation`; the code must differ
from the task), `task` (with the exact output format and one worked input), `hints` (exactly two: the first
points to the idea, the second is almost the answer), `solutionExplanation` and `whyItMatters` (one or two
concrete sentences).

- Informal «ти»; terms from the glossary. A new term goes into `docs/glossary.md` in BG, EN and FR in the
  same commit as its first use.
- Buttons are named by their label: BG **Изпълни**, EN **Run**, FR **Exécuter**.
- Money in euro, metric units, neutral names, the year 2027 in dates, no brands or real people.
- English and French are written from the approved Bulgarian text: same meaning, same code. French follows
  the OQLF typography rules in the glossary (non-breaking space before `:`, none before `; ? !`).

## 4. Check it

```
npm run validate                                  # schemas, required languages, French typography
npx vitest run src/content -t "<module>/<NN-slug>"   # runs the lesson in real Python (Pyodide)
npm run lint                                      # Prettier also formats the JSON files
```

The content test runs the solution (must pass), and the starter code, the example and every mistake (each
must fail). Then open the lesson with `npm run dev` and solve it once by hand, on a phone-sized window too.

## 5. Open the pull request

One batch of lessons per branch and pull request. List the new lesson ids, the check types, new glossary
terms and anything doubtful. CI runs the full suite; the build reports the size of the offline precache,
which now includes the new lesson.
