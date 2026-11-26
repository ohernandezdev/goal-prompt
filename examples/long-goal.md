/goal
Goal: Build an order and inventory system for a small bakery, usable from a CLI and an HTTP API that share one core module.

Output:
- TypeScript on Node 22; SQLite via better-sqlite3; API on node:http, CLI on node:util parseArgs; no other frameworks.
- Product: name + recipe (ingredient, quantity per unit).
- Ingredient: stock, unit (g|ml|unit), low-stock threshold.
- Order: customer, delivery date, lines (product, quantity).
- Confirm order -> deduct each ingredient's total for all lines.
- After any stock change, warn for every ingredient below its threshold.
- Daily production report (date): units per product to bake, from confirmed orders due that date.
- Weekly purchase report (week): ingredient needed by that week's confirmed orders minus current stock.
- CSV export of reports and products; CSV import of products with recipes.
- Roles: admin (all), clerk (create/confirm orders only; no edits to products, ingredients, stock).
- Audit log of every change: who, when, what.
- README: install, run CLI, run API, CSV formats.

Acceptance:
- Confirming with insufficient stock fails atomically: order stays unconfirmed, no stock changes, error lists every short ingredient and the missing quantity.
- Report totals equal hand-summed confirmed orders.
- Tests cover products, ingredients, orders, confirmation, alerts, both reports, CSV export/import, roles, audit log.
- Line coverage >= 80%.
- Weekly report for 1000 orders < 500 ms.
- Clerk editing a product, ingredient or stock -> API 403; CLI error + non-zero exit.

Limits:
- 2 hours. Order: data model + confirmation with stock deduction + their tests; then reports; then CSV; then roles + audit log.
- At 90 min, if core + reports aren't done, cut CSV import and audit log and note it in README.
- No web UI.
- Minor ambiguity: assume, document in README, don't ask.
