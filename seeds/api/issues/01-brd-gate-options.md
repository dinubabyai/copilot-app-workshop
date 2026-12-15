---
title: "BRD FOPS-API-001: Conflict-aware gate options for a flight"
labels: api, brd, priority: high
---
## 📄 Business Requirements Document — FOPS-API-001

| | |
|---|---|
| **Requester** | DEL Terminal 3 Duty Manager |
| **Priority** | High |
| **Type** | New read-only operations endpoint |
| **Used in workshop module** | 3 — Copilot Fusion & your first session |

### 1. Business context

When a gate has to change (aircraft swap, late inbound, maintenance), the duty manager picks a new gate by trial and error:
they try `PATCH /api/flights/:flightNumber/gate`, get a `409` that names a conflicting flight, and try again. Every failed
attempt costs minutes while passengers wait. Operations wants to **see every gate and whether it is free for this flight
before** committing to a change.

### 2. Objectives and success metrics

- The duty manager finds a free gate with **one** request instead of several `409` retries.
- The availability answer is **always consistent** with what `PATCH .../gate` would do (same rule, same code path).

### 3. Scope

**In scope:** one new endpoint that reports, for one flight, the availability of every known gate.
**Out of scope:** changing the gate, notifying passengers, new data tables, UI work (the web app is not touched).

### 4. Functional requirements (MoSCoW)

| ID | Priority | Requirement |
|---|---|---|
| FR-1 | Must | `GET /api/flights/:flightNumber/gate-options` returns **one entry per known gate** (the gates in `src/services/gates.ts`). |
| FR-2 | Must | Each entry has: `gate` (string), `current` (boolean — it is the flight's present gate), `available` (boolean), `conflicts` (array of `{ flightNumber, estimatedDeparture, minutesApart }`). |
| FR-3 | Must | A gate is **unavailable** when another *active* flight at that gate has an estimated departure less than **45 minutes** away. Active = status is not `DEPARTED`, `CANCELLED` or `ARRIVED`. The flight itself never conflicts with itself. |
| FR-4 | Must | The 45-minute rule must come from the **existing** gate-change logic (`GATE_TURNAROUND_MINUTES` / `GateChangeService.findConflicts`). Do **not** copy the rule. |
| FR-5 | Must | Ordering: available gates first, then unavailable gates. Within each group the flight's current gate comes first, then ascending **numeric** gate number (10 before 11, 18 after 17). |
| FR-6 | Must | Same guards as a gate change: unknown flight → `404`; flight is `DEPARTED`, `ARRIVED` or `CANCELLED` → `409`; malformed flight number → `400` (zod validation). The API key is checked **first** (FR-7), so a missing key always gives `401`, even with a malformed flight number. |
| FR-7 | Must | The endpoint requires the `x-api-key` header (it exposes operations data). Missing or wrong key → `401`. |
| FR-8 | Should | Optional query `?availableOnly=true\|false` (lower case). `true` returns only available gates; `false` behaves like leaving it out. Any other value (empty, `1`, `yes`, `TRUE`) → `400`. |
| FR-9 | Could | `meta.recommendedGate`: the first available gate that is **not** the current gate, or `null` when there is none. |

### 5. Response contract

```jsonc
// GET /api/flights/AI-503/gate-options   (header: x-api-key)
{
  "data": [
    { "gate": "12", "current": true,  "available": true,  "conflicts": [] },
    { "gate": "10", "current": false, "available": true,  "conflicts": [] },
    // ... gates 11, 15, 16, 18 (available) then 14, 17 (unavailable)
    { "gate": "14", "current": false, "available": false,
      "conflicts": [ { "flightNumber": "AI-143", "estimatedDeparture": "2026-12-16T05:20:00.000Z", "minutesApart": 10 } ] }
  ],
  "meta": { "flightNumber": "AI-503", "turnaroundMinutes": 45, "recommendedGate": "10" }
}
```

### 6. Non-functional requirements

- Strict TypeScript, **no `any`**; input validated with zod in `src/routes/schemas.ts`.
- **No new dependencies**, no schema change, no migration.
- Never log passenger data (this endpoint has none, keep it that way).
- Update `docs/openapi.yaml` and the endpoint table in `README.md`.

### 7. Edge cases the implementation must handle

- A flight's **current gate can itself be unavailable** (e.g. AI-915 is at gate 14, but AI-2415 leaves gate 14 only 40 minutes after it). Then `current: true` **and** `available: false`.
- Exactly 45 minutes apart is **not** a conflict (the rule is "less than 45").
- Flight numbers are case-insensitive and accept `AI503` (see `flightNumberParam`).

### 8. Acceptance criteria (Given / When / Then)

Use the seeded data: tests run with the clock fixed to `2026-12-16` (see `tests/helpers.ts`).

1. **Given** AI-503 **when** I call the endpoint with the key **then** I get `200` with 8 entries, one per gate in `GATES`.
2. **Given** AI-503 **then** gates `14` (conflict `AI-143`, 10 min) and `17` (conflict `AI-439`, 10 min) are `available: false`; gates `10, 11, 12, 15, 16, 18` are `available: true`; gate `12` is `current: true`.
3. **Given** AI-915 **then** gate `14` is `current: true` **and** `available: false` (conflict `AI-2415`, 40 min).
4. **Given** a valid key: AI-101 (departed) **then** `409`; `AI-9999` **then** `404`; `FOO` **then** `400`. **Given** no key **then** `401`.
5. **Given** `?availableOnly=true` **then** every returned entry has `available: true`.
6. **Given** the implementation **then** it calls `GateChangeService.findConflicts` for every gate (no copy of the 45-minute rule), and for each gate `available` equals whether `PATCH .../gate` without `force` would succeed (`200`) or be refused (`409`). A test can show this with a spy on `findConflicts` and by comparing the endpoint with a real `PATCH`.
7. `npm run lint && npm run typecheck && npm test && npm run build` all pass; OpenAPI and README updated.

### 9. Open questions for the Plan (decide with Copilot, write the answers in the plan)

- Where should the "which gates are available for flight X" logic live — a new method on `GateChangeService` or a new service? Why?
- Should `conflicts` be sorted? By what?
- Is `minutesApart` signed or absolute? (Whole minutes either way.)

### 10. Definition of done

All acceptance criteria are covered by tests, CI is green, and the pull request description links this issue (`Closes #<this issue number>`).
