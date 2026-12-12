# Task: Modules 7–9 — objects and classes, errors, files

Goal: finish the course past OOP. Agreed with the architect on 2026-12-11, after module 6 was merged:
objects and classes first, then handling errors with `try`/`except`, then files and folders. Errors come
before files because almost every file operation can fail (a missing file, a wrong name), and a learner
should be able to handle that before working with files.

The rules of `docs/tasks/phase-5.md` still apply: one module = one branch = one PR, Bulgarian first,
English and French after "approved", the same lesson quality rules, the same per-batch checklist.

## Module 7 — Objects and classes (`07-oop`, batch I, 8 lessons)

| # | Lesson | New idea | Check |
|---|---|---|---|
| 1 | `01-class` | a class, an object, a method with `self` | `class` |
| 2 | `02-init` | `__init__`, attributes on `self` | `class` |
| 3 | `03-attributes` | default values, attributes that do not come from a parameter | `class`, one case with `kwargs` |
| 4 | `04-methods` | methods that read and change attributes | `class` |
| 5 | `05-str` | `__str__` and how `print` shows an object | `class` (calls `__str__`) |
| 6 | `06-list-of-objects` | a list of objects and a loop over it | `custom`: the test builds its own list |
| 7 | `07-inheritance` | inheritance, overriding a method | `class` on the child class |
| 8 | `08-cart` | capstone: a list attribute, several methods and `__str__` | `class`; a list written in the class body fails |

`super()`, class attributes and private names (`_name`) are left out on purpose. The capstone's theory
names the class-attribute trap only as the reason to create the list in `__init__`.

## Module 8 — Errors (`08-errors`, batch J, 4 lessons)

| # | Lesson | New idea | Check |
|---|---|---|---|
| 1 | `01-try-except` | `try` / `except ValueError` around `int(input())` | `output`, hidden cases with `12.5` and `-1` |
| 2 | `02-specific-errors` | one `except` per kind of error: `ValueError`, `ZeroDivisionError` | `output`; a bare `except:` fails |
| 3 | `03-else-finally` | `else` and `finally`; `KeyError` from a dictionary | `output` |
| 4 | `04-retry` | capstone: `while True` with `try`, `continue` and `break`, plus a range check | `output`, several inputs per case |

`raise` and custom exceptions are left out: they did not fit without crowding the module.

## Module 9 — Files and folders (`09-files`, batch K, 6 lessons)

| # | Lesson | New idea | Check |
|---|---|---|---|
| 1 | `01-write` | `open(path, "w")`, `write`, `close`; reading back with `read()` | `custom`: the test calls `save_list` and reads the file |
| 2 | `02-read` | `with open(...) as file`, `read()` | `custom`: the test writes its own files |
| 3 | `03-lines` | `for line in file`, `strip()`, skipping blank lines | `custom` |
| 4 | `04-append` | mode `"a"` | `custom`: the test deletes the file first |
| 5 | `05-folders` | `os.listdir`, `os.path.join`, `os.path.exists`, `os.makedirs` | `custom`: the test builds its own folder |
| 6 | `06-points` | capstone: a file, a dictionary, `ValueError` and `FileNotFoundError` | `custom` |

In the browser, Python works in a virtual folder in memory (Pyodide's file system), not on the
learner's computer. Every lesson of this module says so in one plain sentence, and nothing it writes
survives a page reload. Every lesson asks for a function, and each check prepares the files it needs
before it calls that function, so files left from an earlier run never decide the result.

## Then

The architect decides what follows module 9.
