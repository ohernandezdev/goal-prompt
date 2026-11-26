# goal-prompt

Agent skill that turns a rough Goal / Output / Acceptance / Limits draft (Spanish or English) into a tight
English `/goal` prompt for Claude Code, **and proves it fits the 4000-character `/goal` limit** before
copying it to your clipboard.

- Fixes vague words, contradictions, missing edge cases and missing time limits; lists the real fixes under `Changes:`.
- Measures the exact text you will paste with `scripts/check-length.mjs` (Node, zero dependencies,
  Windows/macOS/Linux): size per section, total, exit 1 over 4000.
- Over 3800 (target) it compresses without dropping requirements and measures again, up to 3 passes.
  Still over 4000: it tells you what it would cut and asks. It never truncates and never copies a prompt over 4000.

## Install

```bash
npx skills add ohernandezdev/goal-prompt
```

The repo is private: the `skills` CLI uses your existing Git / GitHub CLI / SSH auth. Non-interactive, Claude Code only,
current project: `npx skills add ohernandezdev/goal-prompt --skill goal-prompt -a claude-code -y` (add `-g` for all projects).
Layout follows [vercel-labs/skills](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md):
`skills/goal-prompt/SKILL.md` plus `skills/goal-prompt/scripts/`, installed together.

## Use

Paste a draft and ask for a /goal ("convierte esto a /goal"). The skill replies with the prompt, `Changes:`, the
meter's total, and copies it. You can run the meter yourself:

```bash
node skills/goal-prompt/scripts/check-length.mjs prompt.md          # or: cat prompt.md | node .../check-length.mjs
node skills/goal-prompt/scripts/check-length.mjs --copy prompt.md   # copies only if it passes
```

Exit codes: `0` within 4000 (prints `WARN` above the 3800 target), `1` over 4000, `2` empty input or usage error,
`3` no clipboard tool worked.

## Where the limit comes from

- Claude Code docs, [Keep Claude working toward a goal](https://code.claude.com/docs/en/goal): "The condition can be up to 4,000 characters."
- How it counts, read from the Claude Code 2.1.332 bundle (`/goal` command handler):
  `let t=i.trim(); ... if(t.length>H5n) ... "Goal condition is limited to ${H5n} characters (got ${t.length})"` with `H5n=4000`.
  So the condition is the trimmed text **after** `/goal`, measured with JavaScript `String.length`: UTF-16 code
  units, not bytes and not grapheme clusters.

The meter counts the same way, after CRLF -> LF and trim, but **includes the `/goal` line** (6 more units), so it is
never looser than Claude Code. Consequences: `á` (NFC) = 1, `🚀` = 2 (surrogate pair), `👍🏽` = 4, `👨‍👩‍👧` = 8.
When code points and units differ, the meter prints both.

## Example

Draft:

```text
Goal: build a state of the art todo app, fancy UI
Output: react app with a nice component library, tasks with priority, filter by priority
Acceptance: it works, tests pass, looks clean
Limits: 45 min, no external deps, use SDD and TDD
```

Result (910 / 4000):

```text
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
```

More in [`examples/`](examples): a Spanish draft (`es-*`), and a first pass that measured 4555 and failed, compressed
to 1845 with all 33 tracked requirements kept (`long-*`). Each `*-goal.md` has its saved meter output (`*.check.txt`).

## Dogfooding

`npm test` (node:test, no dependencies) checks that the repo obeys its own limit:

1. `skills/goal-prompt/SKILL.md`, frontmatter included, is <= 3800 (hard limit 4000). Edit it over and the suite fails.
2. [`examples/dogfood-goal.md`](examples/dogfood-goal.md) is the `/goal` this repo was built from, produced with the
   skill from [`dogfood-draft.md`](examples/dogfood-draft.md). It passes the meter and matches its saved output.
3. Every example and README `/goal` passes; the 4555 first pass fails; the compressed one keeps every requirement.

Plus unit tests for 3999/4000/4001, emoji, accents, CRLF, empty input, stdin/file, `--copy` (mocked clipboard via
`GOAL_PROMPT_CLIPBOARD_FILE`) and the per-section format.

## License

MIT
