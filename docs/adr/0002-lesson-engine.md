# ADR 0002: Lesson engine: content loading, checks and the content test

- Status: accepted (Phase 2)
- Date: 2026-12-07

## Context

Phase 2 turns the proof of concept into a course engine: lessons come from JSON, all four check types
exist, and every lesson must accept its solution and reject typical mistakes. Content must stay data.

## Decisions

1. **Content is bundled with `import.meta.glob`, one lazy chunk per file.** `src/content/loader.ts` globs
   `content/lessons/**`, `content/fixtures/*` and `content/i18n/*/lessons/**`. A new lesson or translation
   needs no change in `src/`, only a rebuild, which every deploy does anyway. Files get hashed names, which
   suits the CacheFirst strategy planned for Phase 4. Fetching raw JSON with StaleWhileRevalidate (spec 5.5)
   is not needed for that, so Phase 4 can revisit it.
2. **One harness entry point for Python-side checks.** `harness.py` runs `function`, `class` and `custom`
   checks and returns raw cases. Pass/fail for value comparisons is decided in TypeScript
   (`engine.ts` + `checks/values.ts`), so it is unit-tested without Python. Tuples and sets are encoded
   as `$tuple` / `$set` and match only with `expectedType` (content-model 5.2).
3. **`custom` runs statement by statement.** Each top-level `assert` is one case and every failure is
   shown. Other statements run in order so later asserts can use them (architect's decision).
4. **The content test runs real Python in Node** using the `pyodide` npm package as a dev dependency,
   pinned to the same version as the CDN (`314.0.8`); a test fails if the two differ. It uses the same
   `harness.py`, `bridge.ts` and `engine.ts` as the worker. For every lesson and fixture: the solution
   passes, each `mistakes` entry fails, the starter code fails. Running this in Playwright instead would
   need a test entry point in the build and would be far slower.
5. **`validate` = Ajv (draft 2020-12, strict) plus cross-file rules**: id matches path, every course lesson
   exists and has a `bg` text, every lesson file is listed in the course, fixtures are not.
6. **Progress keeps `failedChecks`** next to `attempts` (spec 5.4), so hints unlock after exactly two
   failed Checks, also after a reload. A timeout or runner error during Check counts as a failed Check.
7. **Hash routing** (`#/lesson/<id>`) without a router library: GitHub Pages has no rewrites, and reload
   and sharing must work.

## Consequences

- Shiki (Python grammar + two themes, JavaScript regex engine) and markdown-it make the main bundle about
  1.1 MB (350 kB gzip). Code-splitting the lesson renderer is a candidate for Phase 4.
- Module titles are interface strings (`titleKey`) and live in `src/strings.ts` until Phase 3, so a new
  module still needs one string there.
