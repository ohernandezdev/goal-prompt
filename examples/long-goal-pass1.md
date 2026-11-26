/goal
Goal: Please build an order management and inventory system for a small bakery. The system should be usable both from a command-line interface (CLI) and through an HTTP API, and both of them should share the same core logic so that the behavior is consistent across the two interfaces.

Output:
- The project should be written in TypeScript and it should run on Node.js 22. In order to store the data, it should use SQLite through the better-sqlite3 package, and it should not use any heavy frameworks.
- The HTTP API should be implemented with the built-in node:http module so that we do not need to add a web framework such as Express or Fastify.
- The CLI should be implemented with the built-in node:util parseArgs function so that we do not need to add a CLI framework such as Commander or Yargs.
- Products: each product should have a recipe, which is a list of ingredients together with the quantity of each ingredient that is needed in order to make one unit of the product.
- Ingredients: each ingredient should have a current stock quantity, a unit of measure (grams, milliliters or units) and a low-stock threshold.
- Orders: each customer order should have a customer name, a delivery date, and a list of order lines, where each order line has a product and a quantity.
- Confirming an order: when an order is confirmed, the system should make sure to deduct from the ingredient stock the total quantity of each ingredient that is needed for all of the lines of the order.
- Low-stock alerts: after any change to the stock, the system should check every ingredient and it should emit a warning for every ingredient whose stock is below its low-stock threshold.
- Daily production report: for a given date, the system should produce a report that shows how many units of each product need to be baked on that day, based on the confirmed orders that have that delivery date.
- Weekly purchasing report: for a given week, the system should produce a report that shows the quantity of each ingredient that needs to be purchased in order to cover all of the confirmed orders of that week, minus the stock that is currently available.
- It should be possible to export the reports and also the list of products to CSV files.
- It should be possible to import products, together with their recipes, from a CSV file.
- There should be multiple users with two roles: an admin role, which can do everything, and a clerk role, which can create and confirm orders but which cannot edit products, ingredients or stock.
- There should be an audit log that records every change to the data, including who made the change, when it was made, and what was changed.
- The README should document how to install, how to run the CLI, how to run the API, and the format of the CSV files.

Acceptance:
- It should not be possible to confirm an order if there is not enough stock of any of its ingredients; in that case the order should stay unconfirmed, no stock should be changed at all, and the error should list every ingredient that is missing together with the quantity that is missing.
- The daily production report and the weekly purchasing report should add up: the totals in the reports should be equal to the totals that you get by summing the confirmed orders by hand.
- There should be tests for everything, which means tests for products, ingredients, orders, order confirmation, low-stock alerts, both reports, the CSV export, the CSV import, the roles and the audit log.
- The test coverage should be high, which means that the line coverage reported by the test runner should be at least 80 percent.
- The system should be fast, which means that generating the weekly purchasing report for 1000 orders should take less than 500 milliseconds.
- A clerk who tries to edit a product, an ingredient or the stock should receive a 403 error from the API and an error message with a non-zero exit code from the CLI.

Limits:
- The total time budget is 2 hours. Please make sure to build the core first: the data model, order confirmation with stock deduction, and the tests for those, and only after that move on to the reports, then to the CSV import and export, and finally to the roles and the audit log.
- At the 90 minute mark, if the core and the reports are not finished, cut the CSV import and the audit log and document that they were cut in the README.
- There should be no web user interface of any kind.
- If something is ambiguous but minor, please make a reasonable assumption and document that assumption in the README instead of asking.
