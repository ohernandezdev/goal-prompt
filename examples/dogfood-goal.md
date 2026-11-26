/goal
Goal: Build the private repo ohernandezdev/goal-prompt: an agent skill, installable with `npx skills add ohernandezdev/goal-prompt`, that turns a Spanish or English Goal/Output/Acceptance/Limits draft into an English /goal prompt and proves it fits the /goal length limit.

Output:
- skills/goal-prompt/SKILL.md (layout verified against the vercel-labs/skills docs): parse, translate, fix ambiguity and contradictions, short "Changes:" list, clipboard copy.
- skills/goal-prompt/scripts/check-length.mjs: Node, 0 dependencies, Windows/macOS/Linux. Input from a file or stdin; CRLF->LF; counts the exact pasted text incl. the /goal line; prints size per section and total; exit 1 if > 4000; --copy copies only on pass.
- Length gate in SKILL.md: after writing the prompt, run the script; if > 3800, compress (drop filler, merge bullets, name things once, digits over words) and re-measure; max 3 passes; still > 4000 -> list the cut requirements and ask. Never truncate, never copy > 4000.
- examples/: an English and a Spanish before/after, one first pass > 4000 plus its compressed version, and this prompt (dogfood-goal.md) with the saved meter output.
- README (English): what it does, install, usage, limit source, dogfooding. MIT license. package.json with "test", no runtime deps.

Acceptance:
- The 4000 limit and its counting rule (chars vs bytes, /goal line included or not) are verified in Claude Code docs or source and cited in the README; emoji/surrogate handling follows that source.
- `npm test` (node:test) passes and covers: 3999/4000/4001, emoji, accents, CRLF, empty input, stdin and file input, --copy not copying on fail (mocked clipboard), per-section output format.
- Dogfood tests: SKILL.md incl. frontmatter <= 4000 (target 3800) and fails when edited over; dogfood-goal.md passes the meter and matches its saved output; every README/example "after" prompt passes; the > 4000 first pass fails.
- `npx skills add <local copy> -a claude-code -y` installs SKILL.md plus the script in a temporary project dir.
- PR from a feat/ branch to main with the real `npm test` output in the description.

Limits:
- Repo stays private; no npm publish.
- Do not install into or edit ~/.claude or its skills; install tests only in a temp dir.
- Conventional Commits in English, no Co-Authored-By.
- Order: meter + tests, SKILL.md, examples + dogfood, README, install check, PR.
- Minor ambiguity: assume, document in the PR, don't ask.
