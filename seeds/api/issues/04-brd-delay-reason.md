---
title: "BRD FOPS-API-003: Delay reason on the flight status endpoint"
labels: api, brd, priority: high, passenger-experience
---
## 📄 Business Requirements Document — FOPS-API-003

| | |
|---|---|
| **Requester** | Customer Experience team |
| **Priority** | High |
| **Type** | Data model + API change (needs a migration) |
| **Used in workshop module** | 9 — Projects (the web half is the web repo's BRD FOPS-WEB-004) |

### 1. Business context

Passengers complain that they see *that* a flight is delayed but never *why*. Customer care agents answer the same
"why is my flight late?" question hundreds of times per disruption. Operations already knows the reason when they
record the delay — the API just has nowhere to store it.

### 2. Objectives and success metrics

- Every delay recorded by operations can carry a **standard reason code**.
- Passenger-facing apps can display the reason (web BRD FOPS-WEB-004 depends on this).
- Old clients that do not send a reason keep working unchanged.

### 3. Scope

**In scope:** store, validate, return and log a delay reason; migration with backfill and rollback; OpenAPI; seed data.
**Out of scope:** passenger notifications (a separate issue), free-text reasons, translating reasons (the web app does that).

### 4. Functional requirements (MoSCoW)

| ID | Priority | Requirement |
|---|---|---|
| FR-1 | Must | New type `DelayReason` = `WEATHER` \| `ATC` \| `TECHNICAL` \| `CREW` \| `LATE_INBOUND`. |
| FR-2 | Must | `Flight` gets `delayReason: DelayReason \| null`. It is **always present** in flight responses (`null` when there is no reason). |
| FR-3 | Must | `PATCH /api/flights/:flightNumber/status` accepts an **optional** `delayReason`. It is validated with zod in `src/routes/schemas.ts`; unknown values → `400`. |
| FR-4 | Must | `delayReason` is only allowed when `status` is `DELAYED`. Sending it with any other status → `400` (`VALIDATION_ERROR`, path `delayReason`). |
| FR-5 | Must | When the flight leaves the `DELAYED` status (to `BOARDING` or `CANCELLED`) the stored reason is reset to `null`. A repeated `DELAYED` update **without** a reason keeps the previous reason; with a reason it replaces it. A repeated `DELAYED` update with the **same** `delayMinutes` and a new reason updates the stored reason but writes no new event or alert (the existing "delay unchanged" behaviour). `delayReason: null` is rejected with `400`: there is no way to clear a reason while the flight stays `DELAYED`. |
| FR-6 | Must | The `DELAY_UPDATED` flight event message and the ops alert message include the reason when there is one, e.g. `Departure delayed by 40 minutes (reason: WEATHER)`. The ops alert gets the same ` (reason: X)` suffix right after `(was N)`, e.g. `AI-173 DEL-SFO delayed 45 min (was 0) (reason: CREW). New ETD 07:00 UTC, gate 17.` With no reason both messages stay unchanged. |
| FR-7 | Must | New migration `004_delay_reason` in `src/store/migrations/` with `up` (adds `delayReason: null` to **every existing flight**, backfill) and `down` (removes the field), registered in `migrations/index.ts`. Persisted snapshots (`DATA_FILE`) must load and migrate correctly. |
| FR-8 | Must | Seed data: the four seeded delayed flights get reasons — **AI-503 `WEATHER`**, **AI-2803 `LATE_INBOUND`**, **AI-915 `ATC`**, **AI-127 `TECHNICAL`**. All other flights `null`. |
| FR-9 | Must | `docs/openapi.yaml` documents the new field on `Flight` and on the status request body. |
| FR-10 | Should | `GET /api/flights?delayReason=WEATHER` filters by reason (invalid value → `400`). |

### 5. Contract

```jsonc
// PATCH /api/flights/AI-173/status   (x-api-key)
{ "status": "DELAYED", "delayMinutes": 45, "delayReason": "CREW" }

// 200
{ "data": { "flightNumber": "AI-173", "status": "DELAYED", "delayMinutes": 45, "delayReason": "CREW", "...": "..." } }

// PATCH /api/flights/AI-173/status
{ "status": "BOARDING", "delayReason": "CREW" }
// 400  { "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed",
//          "details": [ { "path": "delayReason", "message": "delayReason is only allowed when status is DELAYED" } ] } }
```

### 6. Non-functional requirements

- Follow `AGENTS.md`: *"Schema changes need a migration with backfill and rollback, and every reader of the changed field updated."*
  Find **every** reader and writer of `Flight` (services, repositories, snapshot code, seed, tests) and update them.
- TypeScript strict, no `any`. No new dependencies.
- Never log passenger names or PNRs.

### 7. Edge cases

- `down` migration followed by `up` must round-trip without losing flights; reasons are dropped by `down`, so after `up` every `delayReason` is `null`.
- Snapshot written by the old schema version (3) is loaded: flights get `delayReason: null`.
- `DELAYED → DELAYED` with a **smaller** delay and no reason keeps the old reason.
- Existing tests that assert the migration lists or the schema version must be updated: `tests/migrations.test.ts` (the applied / rolled-back lists gain `4_delay_reason`) and `tests/flights.test.ts` (`GET /api/health` now reports `schemaVersion: 4`).

### 8. Acceptance criteria

1. `GET /api/flights/AI-503` returns `delayReason: "WEATHER"`; `GET /api/flights/AI-101` returns `delayReason: null`.
2. Delaying AI-173 with `delayReason: "CREW"` returns it, and its timeline event says `(reason: CREW)`.
3. `delayReason` with status `BOARDING` → `400`; `delayReason: "RAIN"` → `400`.
4. Moving a delayed flight to `BOARDING` resets the reason to `null`.
5. `tests/migrations.test.ts` proves `up` backfills and `down` removes the field, including a v3 snapshot loading cleanly.
6. `npm run lint && npm run typecheck && npm test && npm run build` pass; OpenAPI updated.

### 9. Definition of done

CI green, PR description contains `Closes #<this issue number>`, and the web repo's BRD FOPS-WEB-004 can be implemented against this contract.
