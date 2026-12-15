---
title: Add caching headers to GET /api/flights for the departures board
labels: api, priority: low
---
flight-ops-web polls `GET /api/flights` every 30 seconds from every open browser. Most polls return identical data.

**Request**
- Return an `ETag` (hash of the payload) and `Cache-Control: public, max-age=15`.
- Honour `If-None-Match` with `304 Not Modified`.
- Apply to `GET /api/flights` and `GET /api/flights/:flightNumber` only (never to authenticated endpoints).

**Acceptance criteria**
- [ ] Tests for 200 + ETag, 304 on match, new ETag after a status change
