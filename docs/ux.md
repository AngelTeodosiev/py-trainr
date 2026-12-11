# Py-TrainR — UX and Design System

## 1. Direction: "Python learning lab"

Calm, ordered, functional. Not a professional IDE, not a children's game. Focus on the lesson and the code,
minimal visual noise. Color carries meaning (accent, success, error), never decoration.

## 2. Principles

| Principle | Rule |
|---|---|
| Zero setup | Open the app → a lesson with a ready editor. No sign-up, no empty screens |
| Micro-learning | A lesson takes 3–5 minutes and ends with an action or a check |
| Safe to fail | Errors, reset and retry with a neutral, encouraging tone |
| Explaining feedback | Expected vs Actual, not just red text |
| Progressive disclosure | Hints and technical details appear only when needed |
| Consistency | Every lesson has the same structure and controls |

## 3. Information architecture

```
Py-TrainR
├── Home: welcome, Continue, what Py-TrainR is, course contents
├── Course
│   └── Module 1…7
│       └── Lesson
├── Scratchpad
└── Settings (#/settings: language, theme, install, export / import)
```

## 4. Top app bar (56 px)

- Left: menu (drawer with modules and progress), current module and lesson title.
- Center: module progress, e.g. `3 / 12` with a bar.
- Right: Python status (`Preparing…` / `Ready`), language `BG | EN | FR`, theme toggle, backup.

## 5. Desktop and tablet: split screen

Default split 42% lesson / 58% workspace, draggable divider. Narrow tablets switch to tabs.

```
┌──────────────────────────────────────────────────────────────────────┐
│ ☰ Module 4: Loops · Lesson 3/10  ■■■□□□□  {-_-}           BG▾  ☾  ⇩ │
├───────────────────────────┬──────────────────────────────────────────┤
│ LESSON                    │ 1  for i in range(3):                    │
│ Theory (3–6 sentences)    │ 2      print(i)                          │
│ Analogy (optional)        │                                          │
│ Example + explanation     │ [▶ Run] [✓ Check] [↺ Reset]   stdin ▸    │
│                           ├──────────────────────────────────────────┤
│ TASK                      │ OUTPUT · TESTS                           │
│ Print the numbers 0 to 2. │ ✓ Test 1  expected "0\n1\n2"  got same   │
│ [💡 Hint 1/2]             │ ✗ Test 2  expected …          got …      │
├───────────────────────────┴──────────────────────────────────────────┤
│ [← Previous]                                          [Next lesson →] │
└──────────────────────────────────────────────────────────────────────┘
```

The results panel is collapsible and resizable. "Next lesson" gets the accent after a pass.

## 6. Mobile (< 768 px)

- Tabs under the top bar: **Lesson | Code | Result**, with a dot badge on Result when there is a new result
  or a failed test.
- Fixed bottom action bar: **Run** and **Check**, reachable with the thumb.
- Keyboard helper bar above the on-screen keyboard, 7 keys: `Tab` (4 spaces), `:`, `()`, `[]`, `""`, `=`, `_`.
  A pair key inserts both characters and puts the cursor between them. Seven 44 px keys fit a 375 px
  screen without scrolling.
  It appears while the editor has focus, sits on the bottom bar and moves above the keyboard
  (Visual Viewport API). Its buttons never take focus, so the cursor and the keyboard stay.
- Switching tabs never loses code, cursor, undo history or results: the three panels stay mounted and
  only the selected one is shown.
- The Lesson tab ends with the task and a **Go to code →** button. The app bar scrolls away; the tabs stay
  at the top.
- Touch targets are at least 44 px.

## 6a. Example and task

Learners copied the example instead of solving the task (Phase 2 acceptance testing), so:

- The example is a different kind of block: heading **Example — read only**, a muted surface with a dashed
  border, highlighted code with no editor look (no gutter, no line numbers, no cursor).
- **▶ Run example** runs the example in the worker and shows its output under it. It never touches the
  editor, the results panel or progress.
- On desktop the task sits directly above the editor, in the workspace column; the lesson column ends with
  the example.

## 7. Color tokens

Every color lives in `src/theme.css`; components use only the tokens. `src/theme/contrast.test.ts` measures
each pair below in both themes and fails the build if one drops under WCAG AA (4.5:1 for text, 3:1 for
borders and the focus ring).

**Brand (from the logo):** navy-900 `#001B3D`, navy-700 `#002E7E`, gold-400 `#FDCC02`, blue-500 `#0078E4`,
white.

- Gold never carries text on white (1.52:1). Text on gold is navy (8.16:1 light, 11.28:1 dark). Gold marks
  the *selected* thing: the current tab, the chosen language, the current lesson in the drawer, the
  hint border.
- White on brand blue is 4.37:1, under AA for small text. Buttons with white text (Run) therefore use a
  darker shade of it, `--color-accent` `#0070D6` (4.90:1). Brand blue itself marks the current editor line
  (a 3 px bar and a light tint, never behind text alone).
- Primary (Check, Continue) is navy-700 with white text in light, gold with navy text in dark.
- The dark theme uses neutral near-black grays for the page and surfaces (`#1a1a1a`, `#262626`); navy,
  gold and blue stay as brand accents.
- Status is never shown by color alone: ✓ / ✗ and a text, plus a robot face (§7a).

Ratios: the lowest of the token on `--color-bg`, `--color-surface` and `--color-surface-muted`.

| Token | Role | Light | min ratio | Dark | min ratio | Needs |
|---|---|---|---|---|---|---|
| `--color-bg` | Page background | `#f4f6fa` | — | `#1a1a1a` | — | — |
| `--color-surface` | Cards, app bar, editor | `#ffffff` | — | `#262626` | — | — |
| `--color-surface-muted` | Example, gutters, inline code | `#e9eef5` | — | `#202020` | — | — |
| `--color-text` | Body text | `#0f1e36` | 14.30 | `#f2f2f2` | 13.52 | 4.5:1 |
| `--color-heading` | Headings | `#002e7e` | 10.65 | `#ffffff` | 15.13 | 4.5:1 |
| `--color-text-muted` | Secondary text | `#46536b` | 6.65 | `#bdbdbd` | 8.06 | 4.5:1 |
| `--color-link` | Links, link buttons | `#005bb5` | 5.69 | `#7cc0ff` | 7.81 | 4.5:1 |
| `--color-success` | Success text | `#146c2e` | 5.60 | `#7ee29a` | 9.54 | 4.5:1 |
| `--color-error` | Error text | `#b3261e` | 5.61 | `#ff9b91` | 7.46 | 4.5:1 |
| `--color-border` | Input and button borders | `#75839b` | 3.29 | `#8c8c8c` | 4.50 | 3:1 |
| `--color-focus` | Focus ring | `#002e7e` | 10.65 | `#fdcc02` | 9.96 | 3:1 |
| `--code-text` | Code text | `#0f1e36` | 14.30 | `#e8eef6` | 12.97 | 4.5:1 |
| `--code-keyword` | Code: keywords, True/False/None | `#7a2aa8` | 6.61 | `#dcaaff` | 8.10 | 4.5:1 |
| `--code-string` | Code: strings | `#0b6b3a` | 5.67 | `#8ee3a5` | 9.86 | 4.5:1 |
| `--code-comment` | Code: comments | `#545f73` | 5.52 | `#a3b0c4` | 6.89 | 4.5:1 |
| `--code-number` | Code: numbers | `#005bb5` | 5.69 | `#8ccaff` | 8.65 | 4.5:1 |
| `--code-function` | Code: function and class names | `#8a4500` | 6.14 | `#ffcf70` | 10.39 | 4.5:1 |
| `--code-punctuation` | Code: punctuation | `#3a475e` | 8.03 | `#c5d0df` | 9.70 | 4.5:1 |

| Pair (text on fill) | Use | Light | Dark | Needs |
|---|---|---|---|---|
| `--color-on-accent` on `--color-accent` | Run button | `#ffffff` on `#0070d6`: 4.90 | `#ffffff` on `#0070d6`: 4.90 | 4.5:1 |
| `--color-on-primary` on `--color-primary` | Check button, Continue | `#ffffff` on `#002e7e`: 12.41 | `#001b3d` on `#fdcc02`: 11.28 | 4.5:1 |
| `--color-on-gold` on `--color-gold` | Selected tab, language, current lesson | `#002e7e` on `#fdcc02`: 8.16 | `#001b3d` on `#fdcc02`: 11.28 | 4.5:1 |
| `--color-text` on `--color-info-bg` | Info message, update banner | `#0f1e36` on `#fff3c4`: 14.98 | `#f2f2f2` on `#3a3205`: 11.45 | 4.5:1 |
| `--color-success` on `--color-success-bg` | Success message | `#146c2e` on `#e2f3e7`: 5.66 | `#7ee29a` on `#0d3a22`: 8.04 | 4.5:1 |
| `--color-error` on `--color-error-bg` | Error message | `#b3261e` on `#fbe5e3`: 5.42 | `#ff9b91` on `#4a1518`: 7.33 | 4.5:1 |
| `--color-on-badge` on `--color-badge` | Offline badge | `#ffffff` on `#46536b`: 7.75 | `#001b3d` on `#b4c2d8`: 9.52 | 4.5:1 |

Lesson code (Shiki's css-variables theme) and the editor (a CodeMirror `HighlightStyle`) read the same
`--code-*` tokens, so a theme switch restyles both without re-highlighting or recreating the editor.

**Theme choice.** `settings.theme` is `system` (default), `light` or `dark`. `system` follows
`prefers-color-scheme` and reacts when it changes. The theme is applied to `<html data-theme>` before the
first render, and `<meta name="theme-color">` follows it (the app bar color). The top-bar button cycles
System → Light → Dark (◐ ☀ ☾, its label names the current and the next choice); the settings page offers
the same choice as radio buttons.

## 7a. Robot faces

The robot from the logo, as text in IBM Plex Mono. It has no name. The faces are `aria-hidden="true"` and
always sit next to a text that says the same thing, so screen readers read only that text. One map:
`src/features/mascot/faces.ts`.

| Face | State | Where |
|---|---|---|
| `{-_-}` | Idle, Python ready | Python status; results before a run, or after a run without tests |
| `{'.'}` | Python loading or restarting; code running | Python status; results |
| `{^_^}` | All tests passed | Results heading |
| `{'o'}` | A test failed, an error, Python could not start | Results heading; Python status |
| `{'?'}` | Hint shown | Each hint heading |
| `{x_x}` | Timeout | Results heading |
| `{-.-}` | Offline | Offline badge |

## 8. Typography

- UI and lessons: **IBM Plex Sans** (400, 600). Code and editor: **IBM Plex Mono** (400, 600).
- Both are self-hosted from `@fontsource` (`src/fonts.css`): only the latin, latin-ext (French) and cyrillic
  (Bulgarian) subsets, `woff2`, `font-display: swap`, with `unicode-range` so a page downloads only the
  subsets it uses. All twelve files (≈ 180 KB) are precached for offline use.
- They are used only through the tokens `--font-sans` and `--font-mono`, so a font changes in one place.
- **Bulgarian letter forms.** With `lang="bg"` IBM Plex switches to its Bulgarian forms (д, т, в drawn like
  g, m, b). The architect chose the standard Cyrillic forms: `:lang(bg) { font-feature-settings: "locl" 0; }`
  turns off only the localized forms. `lang` stays `bg` for screen readers, hyphenation and spelling.
- Type scale (tokens in `src/theme.css`): `--text-sm` 14 px (secondary, status on phones), `--text-base`
  16 px (body, section headings), `--text-lg` 22 px (lesson title, 600), `--text-xl` 28 px (home heading).
  Line height 1.6 for lesson text, 1.3 for headings. Lesson text max width 65ch.
- Spacing `--space-1…6` (4, 8, 12, 16, 24 px); radius `--radius-sm` 4 px (buttons, inputs, messages),
  `--radius-md` 8 px (example block). Flat style: no shadows or gradients; separation by surface color
  and 1 px dividers.
- Code 14 px / 1.5; Plex Mono has a clear 0/O and 1/l/I.
- **Logo.** The square logo with its dark background is the only logo (`brand/py-trainr-logo.png`), also on
  light backgrounds, with rounded corners. Top bar: 32 px next to "Py-TrainR" (under 420 px the logo stands
  alone and the name stays for screen readers, so the top row fits). Home: 160 px (120 px on phones)
  above the heading. In both places it is decorative (`alt=""`): the name is in the text next to it.
- Editor font size adjustable in settings.

## 9. States and micro-interactions

| State | Behavior |
|---|---|
| Python loading | Lesson and editor usable. Run shows "Preparing Python…" and runs automatically when ready |
| Python ready | Only the idle robot face stays in the top bar; "Python ready" is for screen readers. The text shows while Python loads, restarts or has failed |
| Pass | All tests green with check icon and text; progress saved; Next lesson highlighted; `Ctrl/Cmd+Enter` goes next |
| Fail | Failed tests expand with Expected / Actual and highlight whitespace or type differences |
| 2 failed checks | Banner "Stuck? See a hint" |
| Timeout | Message "Your code ran too long (maybe an endless loop?)"; Python restarts; code kept |
| Offline | "Offline" badge in the top bar. "Ready offline" (screen readers only) once the app and Python are cached |
| New version | Banner "New version available" with **Reload**; never reloads on its own, saves first |

Animations only to explain a change. With `prefers-reduced-motion: reduce` every animation and transition
is cut to near zero and smooth scrolling is off (`src/index.css`).

## 10. Accessibility (WCAG 2.1 AA)

- Text contrast ≥ 4.5:1. Status never by color alone (icon + text).
- Full keyboard navigation, visible focus, logical tab order; editor does not trap focus (Esc exits).
- `aria-live="polite"` for run results and Python status.
- Touch targets ≥ 44 px on mobile.
- Text zoom to 200% without loss of function.

## 11. Microcopy tone

Friendly, short, on "you" (BG: "ти"). Errors describe what happened and what to try, never blame.
All strings live in `content/i18n/<lang>/ui.json`; no hard-coded text in components.
