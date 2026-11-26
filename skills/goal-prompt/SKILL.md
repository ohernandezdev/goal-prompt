---
name: goal-prompt
description: Turn a rough Goal/Output/Acceptance/Limits draft (Spanish or English) into a tight English /goal prompt for Claude Code, guaranteed to fit the 4000-character /goal limit, and copy it to the clipboard. Use when the user pastes a draft with "Goal:", "Output:", "Acceptance:", "Limits:" or asks to convert, translate, tighten or fix a /goal ("convierte esto a /goal", "mejora este goal").
---

# goal-prompt

Makes a /goal prompt an AI can execute without asking questions, and proves it fits: Claude Code rejects a condition over 4000 characters.

`CHECK` = `node <dir>/scripts/check-length.mjs`, `<dir>` = this file's folder. It counts UTF-16 units (as Claude Code), /goal line included.

## Process

1. **Parse** into Goal / Output / Acceptance / Limits. Infer a missing section; ask only if unguessable and load-bearing.
2. **Translate** to terse technical English.
3. **Improve** only what applies:
   - Vague words ("robust", "modern", "best") → a checkable criterion or one named choice. Web-search a library or version that may have changed.
   - Contradictions across sections → decide the least complex consistent option.
   - Edge cases the domain implies (empty input, ties, bad rows) → one rule each.
   - Stacked methods ("SDD and TDD") → one ordered instruction.
   - No time limit → build order plus a checkpoint ("at X, cut Y"); minor ambiguity → "assume and document, don't ask".
   - Multi-part scope → priority order, core first.
4. **Write** the prompt to a scratch file: line 1 `/goal`, then the four sections with bullets.
5. **Gate (required).** Run `CHECK <file>`. It prints size per section and total; exit 1 means > 4000.
   - Total <= 3800 → step 6.
   - Else compress, keeping every requirement, and run CHECK again:
     - drop filler ("make sure to", "please", "in order to", "it should");
     - merge bullets with the same subject;
     - name each thing once, then refer to it;
     - digits and symbols over words ("3", ">=", "->");
     - Acceptance must not repeat Output; cut examples first;
     - shrink the largest section first.
   - Max 3 passes. 3801-4000 after pass 3 → accept, report it. Still > 4000 → stop: list the requirements you would cut and ask the user which. Never copy.
   - Never truncate. Never drop a requirement silently.
6. **Reply**: the prompt in a fenced block starting `/goal`, then **Changes:** (only fixes that change what gets built: contradictions, ambiguity, limits; not wording), then the CHECK total line.
7. **Copy**: `CHECK --copy <file>`. It copies only if the gate passes. End with its line, e.g. "Copied to clipboard (3512/4000)." Copy the newest version after every revision. Don't copy another way.

## Shape

```
/goal
Goal: ...

Output:
- ...

Acceptance:
- ...

Limits:
- ...
```

## Rules

- Don't add scope the draft never asked for.
- Every bullet is pass/fail checkable.
- One named choice, not a menu.
- Everything in English, whatever the draft language.
