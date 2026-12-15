---
title: Add a baggage-tracking endpoint with tests and API docs
labels: api, passenger-experience
---
Passengers keep asking where their bag is. Add a read-only baggage-tracking endpoint for the self-service flow.

**Request**
- `GET /api/bookings/:pnr/baggage` returns each checked bag's tag, status (`CHECKED_IN`, `LOADED`, `ARRIVED`) and last scan time.
- Like `GET /api/bookings/:pnr`, it is public but must not expose the full passenger name.
- Include tests and update `docs/openapi.yaml`.

> This issue is intentionally vague — a good one to point **Plan mode** at and see which clarifying questions Copilot asks.
