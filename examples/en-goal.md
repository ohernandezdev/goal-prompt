/goal
Goal: Build a single-page todo app in React where tasks have a priority and can be filtered by it.

Output:
- React + Vite app; plain CSS, no component library.
- Task: title (1-100 chars, required), priority low|medium|high, done flag.
- Add, toggle done, delete, filter by priority (all|low|medium|high).
- State in memory; persistence is out of scope.

Acceptance:
- `npm test` (Vitest + Testing Library) passes: add, empty title rejected, toggle, delete, each filter.
- Empty list shows "No tasks"; a filter with no matches shows "No tasks for this priority".
- `npm run build` exits 0.

Limits:
- 45 minutes. Only React, Vite, Vitest and Testing Library.
- Work order: write a failing test per behavior, then the code (tests first, one behavior at a time).
- At minute 30, stop adding features and make the suite green.
- Assume reasonably on minor gaps and note the assumption in README; don't ask.
