Changes:
- "Tests de todo", "cobertura alta", "rapido" -> named test areas, line coverage >= 80%, weekly report for 1000 orders < 500 ms.
- "Sin frameworks pesados" -> one named choice per layer: node:http, node:util parseArgs, better-sqlite3.
- "SQLite" + "no se puede confirmar sin stock" -> atomic confirmation; error lists every short ingredient.
- Delivery order and a 90-minute cut rule (CSV import and audit log go first).

Length gate:
- Pass 1: 4555 / 4000 -> FAIL (exit 1), not copied. See long-goal-pass1.check.txt.
- Pass 2: filler dropped ("should", "in order to", "please make sure"), each component named once,
  Acceptance no longer restates Output, digits over words -> 1845 / 4000, OK. See long-goal.check.txt.
- Requirements kept: all 33 patterns in long-requirements.json appear in both passes (checked by npm test).
