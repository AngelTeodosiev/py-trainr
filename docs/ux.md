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
├── Home / Continue
├── Course
│   └── Module 1…7
│       └── Lesson
├── Scratchpad
└── Settings (#/settings: language, install, export / import; theme arrives in Phase 4b)
```

## 4. Top app bar (56 px)

- Left: menu (drawer with modules and progress), current module and lesson title.
- Center: module progress, e.g. `3 / 12` with a bar.
- Right: Python status (`Preparing…` / `Ready`), language `BG | EN | FR`, theme toggle, backup.

## 5. Desktop and tablet: split screen

Default split 42% lesson / 58% workspace, draggable divider. Narrow tablets switch to tabs.

```
┌──────────────────────────────────────────────────────────────────────┐
│ ☰ Module 4: Loops · Lesson 3/10  ■■■□□□□  ● Python ready  BG▾  ☾  ⇩ │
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

## 7. Color tokens (starting point, verify contrast in real components)

| Role | Light | Dark |
|---|---|---|
| Background | `#F8FAFC` | `#0F172A` |
| Surface / cards | `#FFFFFF` | `#1E293B` |
| Editor background | `#F1F5F9` | `#0B1120` |
| Text | `#0F172A` | `#F1F5F9` |
| Secondary text | `#475569` | `#94A3B8` |
| Primary accent | `#2563EB` | `#3B82F6` |
| Secondary accent | `#D97706` | `#FBBF24` |
| Success | `#15803D` (bg `#DCFCE7`) | `#4ADE80` (bg `#052E16`) |
| Error | `#B91C1C` (bg `#FEE2E2`) | `#F87171` (bg `#450A0A`) |

Theme default: follow the system (`prefers-color-scheme`); the user can override and the choice is saved.

## 8. Typography

- UI and lessons: **IBM Plex Sans** (400, 600). Code and editor: **IBM Plex Mono** (400, 600).
- Both are self-hosted from `@fontsource` (`src/fonts.css`): only the latin, latin-ext (French) and cyrillic
  (Bulgarian) subsets, `woff2`, `font-display: swap`, with `unicode-range` so a page downloads only the
  subsets it uses. All twelve files (≈ 180 KB) are precached for offline use.
- They are used only through the tokens `--font-sans` and `--font-mono`, so a font changes in one place.
- Lesson title 22 px / 1.3 / 600. Body 16 px / 1.6, max width 65ch.
- Code 14–15 px / 1.5; Plex Mono has a clear 0/O and 1/l/I.
- Editor font size adjustable in settings.

## 9. States and micro-interactions

| State | Behavior |
|---|---|
| Python loading | Lesson and editor usable. Run shows "Preparing Python…" and runs automatically when ready |
| Python ready | Status "Python ready" |
| Pass | All tests green with check icon and text; progress saved; Next lesson highlighted; `Ctrl/Cmd+Enter` goes next |
| Fail | Failed tests expand with Expected / Actual and highlight whitespace or type differences |
| 2 failed checks | Banner "Stuck? See a hint" |
| Timeout | Message "Your code ran too long (maybe an endless loop?)"; Python restarts; code kept |
| Offline | "Offline" badge in the top bar. "Ready offline" once the app and Python are cached |
| New version | Banner "New version available" with **Reload**; never reloads on its own, saves first |

Animations only to explain a change. Respect `prefers-reduced-motion`.

## 10. Accessibility (WCAG 2.1 AA)

- Text contrast ≥ 4.5:1. Status never by color alone (icon + text).
- Full keyboard navigation, visible focus, logical tab order; editor does not trap focus (Esc exits).
- `aria-live="polite"` for run results and Python status.
- Touch targets ≥ 44 px on mobile.
- Text zoom to 200% without loss of function.

## 11. Microcopy tone

Friendly, short, on "you" (BG: "ти"). Errors describe what happened and what to try, never blame.
All strings live in `content/i18n/<lang>/ui.json`; no hard-coded text in components.
