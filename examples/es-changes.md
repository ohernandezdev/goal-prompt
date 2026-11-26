Changes:
- "Robusta", "base de datos buena", "que funcione bien" -> checkable status codes and a pytest list.
- "SQLite o Postgres" -> one choice: sqlite3 from the stdlib (also satisfies "no heavy ORM").
- Overlap defined exactly; back-to-back bookings explicitly allowed.
- Edge cases added: start >= end, naive datetimes, unknown id, rebooking a cancelled slot.
- Build order and a minute-45 checkpoint.
