# Py-TrainR — Content Model

Content is data. Adding a lesson or a translation never requires changing `src/`.
Every file is validated against the JSON Schemas in `content/schema/` by `npm run validate` and in CI.

## 1. Files

```
content/
  course.json                                   # order of modules and lessons
  schema/
    course.schema.json
    lesson.schema.json                          # language-neutral part
    lesson-text.schema.json                     # translated part
    ui.schema.json
  lessons/01-first-steps/01-hello.json          # language-neutral
  i18n/bg/lessons/01-first-steps/01-hello.json  # Bulgarian text
  i18n/en/lessons/01-first-steps/01-hello.json
  i18n/fr/lessons/01-first-steps/01-hello.json
  i18n/<lang>/ui.json                           # interface strings
  i18n/<lang>/modules.json                      # module titles
  fixtures/<name>.json                          # test-only lessons, not in course.json
```

Languages: `bg` (the source) is required for every lesson and module title; `en` is required too (the build
fails without it); a missing `fr` file or key is a warning and falls back to `en`. Lesson text falls back
in the order selected language → `en` → `bg`.

Lesson id = `<module-slug>/<lesson-slug>`, e.g. `01-first-steps/01-hello`. Fixture id = `fixtures/<name>`;
fixtures are reachable at `#/lesson/fixtures/<name>` and their text is optional.

## 2. course.json

```json
{
  "schemaVersion": 1,
  "modules": [
    {
      "id": "01-first-steps",
      "lessons": ["01-first-steps/01-hello", "01-first-steps/02-comments"]
    }
  ]
}
```

`course.json` holds only ids and order. Module titles are content, translated per language in
`content/i18n/<lang>/modules.json`, keyed by module id:

```json
{ "01-first-steps": "Първи стъпки", "02-variables": "Променливи и типове" }
```

## 3. Language-neutral lesson

```json
{
  "id": "06-functions/03-return",
  "concept": "return",
  "timeoutMs": 2000,
  "starterCode": "def sq(x):\n    pass\n",
  "stdin": "",
  "check": {
    "type": "function",
    "name": "sq",
    "cases": [
      { "args": [3], "expected": 9 },
      { "args": [-2], "expected": 4 },
      { "args": [0], "expected": 0, "hidden": true }
    ]
  },
  "solution": "def sq(x):\n    return x * x\n",
  "mistakes": ["def sq(x):\n    return x * 2\n", "def sq(x):\n    print(x * x)\n"]
}
```

| Field | Required | Notes |
|---|---|---|
| `id` | yes | Matches the file path |
| `concept` | yes | One core concept per lesson |
| `timeoutMs` | no | Default 2000 |
| `starterCode` | yes | Can be empty |
| `stdin` | no | Fed to `input()`, lines separated by `\n` |
| `check` | yes | See section 5 |
| `solution` | yes | Reference solution; CI runs it and it must pass |
| `mistakes` | no | Array of code strings, each a typical wrong answer; CI runs each and the check must reject it |

## 4. Translated lesson text

```json
{
  "title": "Функция, която връща стойност",
  "theory": "Markdown, 3–6 изречения...",
  "analogy": "Optional. Omit the field when there is no good analogy.",
  "example": { "code": "def add(a, b):\n    return a + b\n\nprint(add(2, 3))", "explanation": "Markdown..." },
  "task": "Напиши функция `sq(x)`, която връща квадрата на `x`.",
  "hints": ["Използвай `return`, не `print`.", "Квадрат на x е `x * x` или `x ** 2`."],
  "solutionExplanation": "Markdown, 1–3 изречения защо решението работи.",
  "whyItMatters": "Един ред: къде се ползва това в реален софтуер."
}
```

`hints` has exactly 2 items. Tone: informal "you" (BG "ти", FR "tu").

## 5. Check types

### 5.1 `output` — compare stdout
```json
{ "type": "output", "expected": "Hello, Ana!\n" }
```
Multiple cases with different stdin:
```json
{ "type": "output", "cases": [ { "stdin": "Ana\n", "expected": "Hello, Ana!\n" }, { "stdin": "Bo\n", "expected": "Hello, Bo!\n", "hidden": true } ] }
```

### 5.2 `function` — call a function
```json
{ "type": "function", "name": "sq", "cases": [ { "args": [3], "expected": 9 } ] }
```
Optional `kwargs` per case. Compared with `==`; floats with tolerance. JSON has no tuple or set, so a case may add
`"expectedType": "tuple"` or `"expectedType": "set"` with `expected` written as a JSON array.
`tuple`: the actual value must be a `tuple` and `list(actual)` must equal `expected`.
`set`: the actual value must be a `set` (or `frozenset`) and equal `set(expected)`.
Any other type (objects, `NaN`, ints beyond 2^53) → use a `class` or `custom` check.
The same `expectedType` is allowed on `class` steps.

### 5.3 `class` — instantiate and call
```json
{
  "type": "class",
  "name": "Counter",
  "cases": [
    {
      "init": { "args": [5] },
      "steps": [
        { "call": "increment" },
        { "call": "increment" },
        { "attr": "value", "expected": 7 }
      ]
    }
  ]
}
```
A step is either `{ "call": name, "args"?: [], "expected"?: any }` or `{ "attr": name, "expected": any }`.

### 5.4 `custom` — author-written Python test
```json
{ "type": "custom", "test": "assert is_even(4) is True, 'msg.even'\nassert is_even(7) is False, 'msg.odd'" }
```
The test runs after the user's code in the same namespace, one top-level statement at a time:
- each top-level `assert` is one test case; its message (or, without a message, its condition) is shown as
  the "Expected" text, and every failing assert is reported, not only the first;
- other top-level statements (setup such as `numbers = [4, 7]`) run in order so later asserts can use them;
  they appear as a case only if they raise.

**Translated messages.** Write each assert message as a key, `msg.<name>` (lowercase letters, digits and
`_`), and put the text for it in the lesson's text file of each language:
```json
"assertMessages": { "msg.even": "The function returns True for an even number" }
```
- Keys are unique only within one lesson; another lesson may use the same name.
- The Bulgarian text is required and must define every key the test uses. An English or French text, if
  the lesson has one, must define them all too (`npm run validate`).
- The message follows the lesson text: selected language, then English, then Bulgarian; a key with no
  entry is shown as it is. A message that does not start with `msg.` is shown as written.
- A message must not give away the expected values of hidden tests. Say what behaviour is wrong, not
  which value the test expects.

Use only when the other types cannot express the check.

## 6. Output normalization (for `output`)

Before comparing: normalize `\r\n` to `\n`; strip trailing whitespace on each line; remove trailing blank
lines. Numbers that parse as floats in the same position are compared with tolerance `1e-9`.
Everything else must match exactly (case and inner spaces matter).

## 7. Writing rules

- One concept per lesson; only use concepts already taught.
- Theory 3–6 sentences, plain words first, then the precise term.
- The example runs as is and differs from the task (the learner must not just copy it).
- At least one hidden or edge case per check, where meaningful.
- Each lesson must accept `solution` and reject at least one typical mistake (CI test for both).
- Hint 1 points to the concept; hint 2 is more concrete but not the full answer.
- `whyItMatters` connects to real use: automation, data, web, cloud.
- Write BG first, then EN and FR; keep the same meaning, examples and variable names in code.
  Code never changes between languages. Use the terms in `docs/glossary.md`.
- When a text names a button, use that button's label in the same language (BG **Изпълни**,
  EN **Run**, FR **Exécuter**; see the glossary).
- French texts follow the OQLF typography rules in `docs/glossary.md`; `npm run validate` checks them.
- Prices are in euro (`12 €`). FR prose writes decimals with a comma (`10,5`); code and expected output
  stay as Python prints them (`10.5`).
