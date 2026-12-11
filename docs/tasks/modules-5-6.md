# Task: Modules 5–6 — lists, dictionaries and functions

Goal: the two modules a learner needs before OOP. Agreed with the architect on 2026-12-11: OOP comes
after these two, because objects usually live in lists, attributes look like a dictionary, and methods
are functions inside a class.

The rules of `docs/tasks/phase-5.md` still apply: one batch = one branch = one PR, Bulgarian first,
English and French after "approved", the same lesson quality rules, the same per-batch checklist.
`docs/content-guide.md` is the short version.

## Module 5 — Lists and dictionaries (`05-lists-dicts`, batch G, 9 lessons)

| # | Lesson | New idea |
|---|---|---|
| 1 | `01-lists` | a list, index, `len()` |
| 2 | `02-append` | empty list, `.append()` in a loop |
| 3 | `03-split` | `.split()` turns a line into a list |
| 4 | `04-for-list` | `for` over a list with a total and a counter |
| 5 | `05-sum-min-max` | `sum()`, `min()`, `max()`, the average |
| 6 | `06-sorted` | `sorted()` and `reverse=True`; `.sort()` changes the list and returns `None` |
| 7 | `07-dicts` | dictionary: key → value, `in`, `KeyError` |
| 8 | `08-dict-counting` | adding and updating keys; a dictionary as a counter |
| 9 | `09-sets` | `set()` removes duplicates |

Sorting was first planned inside lesson 5. The architect split it out on 2026-12-11 so that each
lesson keeps one new idea.

All checks are `output` checks with `stdin`; no lesson needs `def`. `.split()` is allowed from lesson 3
on (it was held back in modules 1–4). Tuples are not a lesson here: they come in module 6, where
`return a, b` gives a natural reason for them.

## Module 6 — Functions (`06-functions`, batch H, about 7 lessons, plan only)

`def` and calling a function; parameters; `return`; several parameters and default values; returning two
values (a tuple, unpacking); local and global variables (scope); a capstone that combines a function with
a list or a dictionary. From this module on, `function` checks (`docs/content-model.md`) are allowed.

## Then

OOP (module 7), planned by the architect after module 6 is merged.
