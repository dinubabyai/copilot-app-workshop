---
title: "BRD FOPS-API-002: Shift handover report for the duty manager"
labels: api, brd, priority: medium, passenger-experience
---
## 📄 Business Requirements Document — FOPS-API-002

| | |
|---|---|
| **Requester** | DEL T3 Operations Control Centre |
| **Priority** | Medium |
| **Type** | New read-only reporting endpoint |
| **Used in workshop module** | 4 — Cloud agent |

### 1. Business context

At every shift change (06:00, 14:00, 22:00 IST) the outgoing duty manager writes a handover note by hand: how many flights
were delayed or cancelled, which gates changed, which alerts fired, and what the incoming manager must watch. It takes about
20 minutes, it is inconsistent, and things get missed. Operations wants the API to produce this summary.

### 2. Objectives and success metrics

- The handover note is produced by **one API call** in under 1 second.
- Every shift handover contains the same sections in the same order.
- The report contains **no passenger personal data** (names, PNRs, emails, phones).

### 3. Scope

**In scope:** one new endpoint producing the report as JSON or as a plain-text note.
**Out of scope:** scheduling or emailing the report, persistence, web UI.

### 4. Functional requirements (MoSCoW)

| ID | Priority | Requirement |
|---|---|---|
| FR-1 | Must | `GET /api/reports/shift-handover` requires the `x-api-key` header (`401` otherwise). |
| FR-2 | Must | Query `from` and `to` are ISO-8601 UTC timestamps (e.g. `2026-12-16T00:00:00.000Z`). Defaults: `to` = now, `from` = `to` − 8 hours. |
| FR-3 | Must | Validation (zod, `400` + `VALIDATION_ERROR`): both must be valid ISO-8601 **UTC** timestamps ending in `Z` (offsets and date-only values are rejected). After the FR-2 defaults are applied, `from` must be before `to` and the window must not exceed 24 hours. |
| FR-4 | Must | `data.flights`: `total`, `departed`, `delayed`, `cancelled` (counts of flights **by current status**), `worstDelay` (`{ flightNumber, delayMinutes }` for the largest `delayMinutes` among non-cancelled flights with `delayMinutes > 0`; the lowest flight number wins a tie; `null` when there is none). |
| FR-5 | Must | `data.gateChanges`: number of `GATE_CHANGED` flight events whose `occurredAt` is inside the window. **Window bounds are inclusive** everywhere in this BRD: `from <= t <= to`. |
| FR-6 | Must | `data.opsAlerts`: counts per severity (`INFO`, `WARNING`, `CRITICAL`, always all three keys) for alerts whose `createdAt` is inside the window. |
| FR-7 | Must | `data.notifications`: `byKind` (counts per `GATE_CHANGE`, `DELAY`, `CANCELLATION`, `BOARDING`, always all four keys) and `failed` (count with status `FAILED`), for notifications whose `createdAt` is inside the window. (Today only `GATE_CHANGE` and `CANCELLATION` notifications are ever created, so `DELAY` and `BOARDING` stay `0`.) |
| FR-8 | Must | `data.attention`: list of `{ flightNumber, reason }` for flights that are `CANCELLED`, or `DELAYED` with `delayMinutes >= 60`, or have a `CRITICAL` alert in the window. One row per flight (the most severe reason wins: Cancelled > Critical alert > Delayed ≥ 60). The `reason` text is exactly `Cancelled`, `Critical alert` or `Delayed <n> min`. Sorted by that severity, then by flight number **numerically** (AI-503 before AI-2415). |
| FR-9 | Must | `meta` contains `from`, `to` (the effective window) and `generatedAt`. |
| FR-10 | Should | `?format=text` returns a plain-text handover note (`Content-Type: text/plain`) with one heading per section: `FLIGHTS`, `GATE CHANGES`, `OPS ALERTS`, `NOTIFICATIONS`, `ATTENTION`. Any other `format` value → `400`. |
| FR-11 | Could | When `attention` is empty the text note says `ATTENTION: nothing outstanding`. |

### 5. Response contract

```jsonc
// GET /api/reports/shift-handover?from=2026-12-16T00:00:00.000Z&to=2026-12-16T08:00:00.000Z
{
  "data": {
    "flights": { "total": 20, "departed": 3, "delayed": 4, "cancelled": 1,
                 "worstDelay": { "flightNumber": "AI-915", "delayMinutes": 75 } },
    "gateChanges": 0,
    "opsAlerts": { "INFO": 0, "WARNING": 0, "CRITICAL": 0 },
    "notifications": { "byKind": { "GATE_CHANGE": 0, "DELAY": 0, "CANCELLATION": 0, "BOARDING": 0 }, "failed": 0 },
    "attention": [
      { "flightNumber": "AI-475", "reason": "Cancelled" },
      { "flightNumber": "AI-915", "reason": "Delayed 75 min" }
    ]
  },
  "meta": { "from": "2026-12-16T00:00:00.000Z", "to": "2026-12-16T08:00:00.000Z", "generatedAt": "..." }
}
```

### 6. Non-functional requirements

- TypeScript strict, **no `any`**; validate with zod in `src/routes/schemas.ts`; use the existing service/repository layering
  (new logic in a service, not in the route). Add repository methods if you need them.
- **PII:** no passenger name, PNR, email or phone anywhere in the response, in logs, or in error messages.
- No new dependencies; no schema change.
- Update `docs/openapi.yaml` and the endpoint table in `README.md`.

### 7. Edge cases

- `from`/`to` omitted; only one of them given; `from == to`; window of exactly 24 h (allowed) vs 24 h + 1 s (rejected).
- Empty window (no events): all counts are `0`, `attention` may still list cancelled/delayed flights (flight status is *current*, not windowed).
- A flight that is both cancelled and has a critical alert appears **once**, as `Cancelled`.

### 8. Acceptance criteria

1. With the seed data and a window covering the seed day, `flights` = `{ total: 20, departed: 3, delayed: 4, cancelled: 1 }` and `worstDelay` = AI-915 / 75.
2. After `PATCH /api/flights/AI-503/gate` to gate `16`, `gateChanges` is `1` for a window that includes "now" (use the injected clock in tests).
3. After delaying AI-173 by 130 minutes, `opsAlerts.CRITICAL` is `1` and AI-173 appears in `attention`.
4. A window outside any event time returns zero event counts.
5. `401` without key; `400` for `from >= to`, for a window over 24 h, for a bad timestamp, and for `format=xml`.
6. `?format=text` returns `text/plain` containing all five headings.
7. No response contains a passenger name or PNR. A privacy test reads real passenger values from the repository at run time and asserts that they appear in neither the JSON nor the text output (do not hard-code personal data in tests).
8. `npm run lint && npm run typecheck && npm test && npm run build` pass; OpenAPI + README updated.

### 9. Definition of done

Tests for every acceptance criterion, CI green, PR description contains `Closes #<this issue number>`.
