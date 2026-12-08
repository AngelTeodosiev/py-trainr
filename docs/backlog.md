# Backlog

Ideas and known problems that are not part of the current phase. Each item has one line of context and
a target phase. Move an item into a task file in `docs/tasks/` when its phase starts.

| Item | Context | Target |
|---|---|---|
| Source-aware checks | For lessons where *how* matters (must use a variable; must comment a line out rather than delete it), a check needs to see the learner's source code, not only its output. | After Phase 4 |
| Tab panels on `<article>` | The mobile Lesson panel is `<article role="tabpanel">`; ARIA in HTML does not allow that role on `article` (Lighthouse "agent accessibility tree" audit, found in Phase 4b). Use a `div` panel with the `article` inside. | Before Phase 5 |
| Theme without JavaScript flash on a slow start | The saved theme is read from IndexedDB before the first render; until then the page follows the system setting. A learner who chose the opposite of the system theme may see the system theme for a moment on a slow device. Mirroring the choice in `localStorage` would allow an inline script in `index.html` to set it earlier. | If it is noticed |
| `npm audit` warnings from `workbox-build` | `glob` and `minimatch` (moderate) come in through `vite-plugin-pwa` → `workbox-build` and run only at build time; nothing reaches the shipped app. `npm audit fix --force` would downgrade `vite-plugin-pwa`. Check again at the next dependency update. | Next dependency update |
| Update banner end-to-end | Playwright cannot intercept the browser's request for a new `sw.js`, so the "new version" flow has unit tests only and is checked by hand after a deploy (ADR 0004). | When Playwright supports it |

## Done

| Item | Done in |
|---|---|
| Separate the example from the task ("Example — read only", task above the editor, ▶ Run example) | Phase 4a |
| Bundle size: the lesson renderer and the editor load with the lesson page | Phase 4a |
| E2E in Chromium, Firefox and WebKit | Phase 4a |
| Dark code theme: lesson code and the editor follow the app theme through the `--code-*` tokens | Phase 4b |
