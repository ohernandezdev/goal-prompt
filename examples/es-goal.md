/goal
Goal: Build a REST API to book meeting rooms: create, list and cancel bookings, with no overlapping bookings per room.

Output:
- Python 3.12 + FastAPI + sqlite3 (stdlib); no ORM.
- POST /bookings {room_id, start, end, owner} -> 201 with id; 422 if start >= end or a field is missing.
- GET /bookings?room_id=&date=YYYY-MM-DD -> bookings sorted by start.
- DELETE /bookings/{id} -> 204; 404 if unknown.
- Times are ISO 8601 UTC; reject naive datetimes with 422.

Acceptance:
- Overlap rule: same room and start < other.end and end > other.start -> 409. Back-to-back (end == next start) is allowed.
- `pytest` passes: create, list, cancel, 404, 422 cases, overlap 409, back-to-back allowed, cancelled slot can be rebooked.
- `uvicorn app:app` starts on an empty DB file.

Limits:
- 60 minutes. Dependencies: fastapi, uvicorn, pytest, httpx only.
- Order: schema + overlap check + its tests first, then the endpoints, then input validation.
- At minute 45, stop new work and make tests green.
- Assume reasonably on minor gaps, note it in README; don't ask.
