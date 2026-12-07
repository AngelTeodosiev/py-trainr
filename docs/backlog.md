# Backlog

Ideas and known problems that are not part of the current phase. Each item has one line of context and
a target phase. Move an item into a task file in `docs/tasks/` when its phase starts.

| Item | Context | Target |
|---|---|---|
| Source-aware checks | For lessons where *how* matters (must use a variable; must comment a line out rather than delete it), a check needs to see the learner's source code, not only its output. | After Phase 4 |
| Dark code theme | Shiki's dark theme is loaded but not active. Switch it with the app theme. | Phase 4b |
| `npm audit` warnings from `workbox-build` | `glob` and `minimatch` (moderate) come in through `vite-plugin-pwa` → `workbox-build` and run only at build time; nothing reaches the shipped app. `npm audit fix --force` would downgrade `vite-plugin-pwa`. Check again at the next dependency update. | Next dependency update |
| Update banner end-to-end | Playwright cannot intercept the browser's request for a new `sw.js`, so the "new version" flow has unit tests only and is checked by hand after a deploy (ADR 0004). | When Playwright supports it |

## Done

| Item | Done in |
|---|---|
| Separate the example from the task ("Example — read only", task above the editor, ▶ Run example) | Phase 4a |
| Bundle size: the lesson renderer and the editor load with the lesson page | Phase 4a |
| E2E in Chromium, Firefox and WebKit | Phase 4a |
