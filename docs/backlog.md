# Backlog

Ideas and known problems that are not part of the current phase. Each item has one line of context and
a target phase. Move an item into a task file in `docs/tasks/` when its phase starts.

| Item | Context | Target |
|---|---|---|
| Separate the example from the task | Learners copied the read-only example instead of solving the task (seen twice in Phase 2 acceptance testing: lessons 2 and 10). Label it "Example — read only", keep the task next to the editor, consider a "▶ Run example" button. | Phase 4 |
| Source-aware checks | For lessons where *how* matters (must use a variable; must comment a line out rather than delete it), a check needs to see the learner's source code, not only its output. | After Phase 4 |
| Bundle size | The main bundle is about 1.1 MB (350 kB gzip) because of Shiki and markdown-it. Code-split the lesson renderer. | Phase 4 |
| Dark code theme | Shiki's dark theme is loaded but not active. Switch it with the app theme. | Phase 4 |
| E2E in more browsers | E2E tests run only in Chromium. Add Firefox and WebKit. | Phase 4 |
