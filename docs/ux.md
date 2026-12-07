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
└── Settings (language, theme, editor font size, export / import)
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
- Keyboard helper bar above the on-screen keyboard: `Tab` (4 spaces), `:`, `(`, `)`, `[`, `]`, `"`, `=`, `_`.
- Switching tabs never loses code.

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

- UI and lessons: Inter or the system sans-serif stack; must render Cyrillic well.
- Lesson title 22 px / 1.3 / 600. Body 16 px / 1.6, max width 65ch.
- Code: JetBrains Mono or Fira Code, fallback `monospace`, 14–15 px / 1.5; clear 0/O and 1/l/I.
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
| Offline | Offline badge; shows whether the course is fully cached |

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
