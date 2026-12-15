# Reference solutions: API issues (FOPS-API-001, FOPS-API-002, on-time bug)

Reference implementations for the three issues in `seeds/api/issues/`, built against a pristine copy of
`sample-app/flight-ops-api`. Each patch is relative to that pristine tree (`git apply` from the repo root of the API).

| Issue | Patch | lint / typecheck / test / build | Tests (before → after) |
|---|---|---|---|
| 01 BRD FOPS-API-001 gate options | `api-001-gate-options.patch` | PASS / PASS / PASS / PASS | 57 → 76 (+19) |
| 02 BRD FOPS-API-002 shift handover | `api-002-shift-handover.patch` | PASS / PASS / PASS / PASS | 57 → 93 (+36) |
| 03 Bug: on-time stats | `api-003-on-time-stats.patch` | PASS / PASS / PASS / PASS | 57 → 62 (+5) |

Each patch was checked with `git apply --check` on a fresh copy of the pristine tree, then applied, and lint, typecheck,
test (and build for 002) were run again on that copy. All green.

How the captures below were made: the real server (`PORT=391xx node --import tsx src/index.ts`, default key `dev-ops-key`),
queried with `curl`. The live server seeds *today's UTC date*, so timestamps show the day the capture ran (2026-12-15),
while the BRDs and the tests use the fixed date 2026-12-16 (`tests/helpers.ts`). Long JSON is trimmed with `jq`.

---

## 01. BRD FOPS-API-001: `GET /api/flights/:flightNumber/gate-options`

### Files changed
- `src/services/gateChangeService.ts`: new `gateOptions()`; `minutesApart()` helper; private `assertGateChangeAllowed()` shared with
  `changeGate()`; exported `GateConflict` / `GateOption` / `GateOptions` types. `findConflicts` and `GATE_TURNAROUND_MINUTES` are reused, not copied.
- `src/routes/schemas.ts`: `gateOptionsQuery` (`availableOnly`: `'true' | 'false'`).
- `src/routes/flights.ts`: the route (key → params → query → service).
- `docs/openapi.yaml`: `GateOption` schema and the path.
- `README.md`: endpoint-table row.
- `tests/gateOptions.test.ts` (new). No existing test changed.

### Answers to the BRD's open questions (section 9)
- The logic lives on `GateChangeService` next to `findConflicts`, so both the PATCH and this read use one code path.
- `conflicts` are sorted by `minutesApart` ascending (closest first), then by flight number.
- `minutesApart` is absolute (whole minutes between the two estimated departures, never negative).

### Real curl output
```
$ curl -s -H 'x-api-key: dev-ops-key' localhost:39101/api/flights/AI-503/gate-options | jq -c '.data[], .meta'
{"gate":"12","current":true,"available":true,"conflicts":[]}
{"gate":"10","current":false,"available":true,"conflicts":[]}
{"gate":"11","current":false,"available":true,"conflicts":[]}
{"gate":"15","current":false,"available":true,"conflicts":[]}
{"gate":"16","current":false,"available":true,"conflicts":[]}
{"gate":"18","current":false,"available":true,"conflicts":[]}
{"gate":"14","current":false,"available":false,"conflicts":[{"flightNumber":"AI-143","estimatedDeparture":"2026-12-15T05:20:00.000Z","minutesApart":10}]}
{"gate":"17","current":false,"available":false,"conflicts":[{"flightNumber":"AI-439","estimatedDeparture":"2026-12-15T05:00:00.000Z","minutesApart":10}]}
{"flightNumber":"AI-503","turnaroundMinutes":45,"recommendedGate":"10"}
-> HTTP 200

$ curl -s -H 'x-api-key: dev-ops-key' 'localhost:39101/api/flights/AI-915/gate-options' | jq -c '.data[] | select(.current or (.available|not))'
{"gate":"14","current":true,"available":false,"conflicts":[{"flightNumber":"AI-2415","estimatedDeparture":"2026-12-15T09:05:00.000Z","minutesApart":40}]}
{"gate":"12","current":false,"available":false,"conflicts":[{"flightNumber":"AI-381","estimatedDeparture":"2026-12-15T08:30:00.000Z","minutesApart":5}]}

$ curl -s -H 'x-api-key: dev-ops-key' 'localhost:39101/api/flights/ai915/gate-options?availableOnly=true' | jq -c '.data[].gate, .meta'
(gates 10, 11, 15, 16, 17, 18, all available)
{"flightNumber":"AI-915","turnaroundMinutes":45,"recommendedGate":"10"}

$ curl -s -w '\nHTTP %{http_code}\n' -H 'x-api-key: dev-ops-key' 'localhost:39101/api/flights/AI-503/gate-options?availableOnly=maybe'
{"error":{"code":"VALIDATION_ERROR","message":"Request validation failed","details":[{"path":"availableOnly","message":"Invalid enum value. Expected 'true' | 'false', received 'maybe'"}]}}
HTTP 400

$ curl -s -w '\nHTTP %{http_code}\n' -H 'x-api-key: dev-ops-key' localhost:39101/api/flights/FOO/gate-options
{"error":{"code":"VALIDATION_ERROR","message":"Request validation failed","details":[{"path":"flightNumber","message":"Flight number must look like AI-503"}]}}
HTTP 400

$ curl -s -w '\nHTTP %{http_code}\n' -H 'x-api-key: dev-ops-key' localhost:39101/api/flights/AI-101/gate-options
{"error":{"code":"CONFLICT","message":"Cannot change gate for a departed flight"}}
HTTP 409

$ curl -s -w '\nHTTP %{http_code}\n' -H 'x-api-key: dev-ops-key' localhost:39101/api/flights/AI-9999/gate-options
{"error":{"code":"NOT_FOUND","message":"Flight AI-9999 not found"}}
HTTP 404

$ curl -s -w '\nHTTP %{http_code}\n' localhost:39101/api/flights/AI-503/gate-options        # no key
{"error":{"code":"UNAUTHORIZED","message":"Missing or invalid API key"}}
HTTP 401

# consistency with PATCH: gate 14 is reported unavailable for AI-503, and PATCH without force refuses it
$ curl -s -w '\nHTTP %{http_code}\n' -X PATCH -H 'x-api-key: dev-ops-key' -H 'content-type: application/json' -d '{"gate":"14"}' localhost:39101/api/flights/AI-503/gate
{"error":{"code":"CONFLICT","message":"Gate 14 is occupied by AI-143 within 45 minutes"}}
HTTP 409
```

### Tests added (`tests/gateOptions.test.ts`, 19)
- returns one entry per known gate
- reports availability, conflicts and the current gate for AI-503
- keeps the current gate first even when it is unavailable (AI-915 at gate 14)
- ignores cancelled and departed flights when looking for conflicts
- treats exactly 45 minutes as free and 44 minutes as a conflict
- reports minutesApart as an absolute value and lists the closest conflict first
- accepts flight numbers without a dash, in any case
- does not change anything
- applies the same guards as a gate change (404, 400, 409)
- requires the API key
- availableOnly: returns only available gates and still recommends a gate
- availableOnly: returns every gate for `availableOnly=false`
- availableOnly: rejects `yes`, `1`, `TRUE` and the empty string (4 tests)
- availableOnly: sets `recommendedGate` to null when no other gate is free
- consistency with PATCH: accepts exactly the gates reported available and rejects the unavailable ones
- consistency with PATCH: reuses `GateChangeService.findConflicts` instead of copying the rule

### BRD CORRECTIONS
1. **FR-8 is ambiguous about `false`.**
   - Old: "Optional query `?availableOnly=true` returns only available gates. Any other value → `400`."
   - New: "Optional query `?availableOnly=true|false` (case-sensitive). `true` returns only available gates; `false` behaves like omitting the parameter; any other value (including an empty value, `1`, `yes`, `TRUE`) → `400`."
2. **Acceptance criterion 6 cannot be tested the way it is written.** `GATE_TURNAROUND_MINUTES` is a module `const`; a test cannot change 45 → 30 at run time, so "the gate-change rule is changed" has no automated form.
   - Old: "**Given** the gate-change rule is changed (e.g. turnaround 45 → 30) **then** this endpoint changes with it, because it reuses the same logic."
   - New: "**Given** the endpoint is implemented **then** it calls `GateChangeService.findConflicts` once per gate (spy), and for every gate, `available: true` if and only if `PATCH /api/flights/:flightNumber/gate` without `force` succeeds (`200`) and `available: false` if and only if it is refused (`409`)."
3. **Clarify section 9 answers the BRD leaves open** (decisions in the reference solution; add them to FR-2 so the answer key is unambiguous):
   - "`minutesApart` is the absolute whole-minute difference between the two estimated departures. `conflicts` are sorted by `minutesApart` ascending, then by `flightNumber`."
4. **FR-5 "ascending gate number"** is numeric today, but gates are strings. All current gates are two digits so numeric and lexical order agree. Suggested wording: "ascending numeric gate number".
5. **FR-6 / FR-7 order** is not stated. Auth runs first (the existing `requireApiKey` precedes param validation), so a request with no key and a malformed flight number gets `401`, not `400`. Suggested wording for AC 4: "**Given** `FOO` with a valid key **then** `400`."

Everything else checked out against the seed: 8 gates (10, 11, 12, 14, 15, 16, 17, 18; there is no gate 13), AI-503 conflicts
(gate 14: AI-143, 10 min; gate 17: AI-439, 10 min), `recommendedGate` `"10"`, AI-915 gate 14 (AI-2415, 40 min), the example ordering.

---

## 02. BRD FOPS-API-002: `GET /api/reports/shift-handover`

### Files changed
- `src/services/reportService.ts` (new): `ReportService.shiftHandover()` and `toText()`. Reads only flights, events, alerts and notifications; passenger data is never touched.
- `src/routes/reports.ts` (new): route, mounted at `/api/reports`.
- `src/routes/schemas.ts`: `shiftHandoverQuery(now)` zod schema factory (defaults, `from < to`, 24 h cap, `format`).
- `src/store/repositories.ts`: `between(from, to)` on the event, notification and ops-alert repositories.
- `src/app.ts`: builds `ReportService`, mounts the router, returns `reports` in `AppContext`.
- `docs/openapi.yaml` (`ShiftHandoverReport` schema + path), `README.md` (table row).
- `tests/shiftHandover.test.ts` (new). No existing test changed.

### Design decisions (all inclusive of the BRD text)
- Window bounds are **inclusive** (`from <= t <= to`).
- `from` / `to` accept ISO-8601 UTC only (`...Z`); offsets, date-only values and impossible dates are `400`.
- `attention` reasons: `Cancelled`, `Critical alert`, `Delayed N min`; sorted by severity, then numerically by flight number (AI-503 before AI-2415).
- `worstDelay`: largest `delayMinutes` among non-cancelled flights; ties go to the lower flight number; `null` when no such flight has `delayMinutes > 0`.
- Text note: `SHIFT HANDOVER <from> to <to> (UTC)`, then the five sections `FLIGHTS`, `GATE CHANGES`, `OPS ALERTS`, `NOTIFICATIONS`, `ATTENTION`. With an empty attention list the last section is the single line `ATTENTION: nothing outstanding`.

### Real curl output
```
$ curl -s -H 'x-api-key: dev-ops-key' 'localhost:39102/api/reports/shift-handover' | jq -c '.'     # defaults: last 8 h, seed data
{"data":{"flights":{"total":20,"departed":3,"delayed":4,"cancelled":1,"worstDelay":{"flightNumber":"AI-915","delayMinutes":75}},
 "gateChanges":0,"opsAlerts":{"INFO":0,"WARNING":0,"CRITICAL":0},
 "notifications":{"byKind":{"GATE_CHANGE":0,"DELAY":0,"CANCELLATION":0,"BOARDING":0},"failed":0},
 "attention":[{"flightNumber":"AI-475","reason":"Cancelled"},{"flightNumber":"AI-915","reason":"Delayed 75 min"}]},
 "meta":{"from":"2026-12-14T22:54:58.489Z","to":"2026-12-15T06:54:58.489Z","generatedAt":"2026-12-15T06:54:58.489Z"}}

$ curl -s -H 'x-api-key: dev-ops-key' 'localhost:39102/api/reports/shift-handover?from=2026-12-15T00:00:00.000Z&to=2026-12-16T00:00:00.000Z' | jq -c '{flights: .data.flights, attention: .data.attention, meta}'
{"flights":{"total":20,"departed":3,"delayed":4,"cancelled":1,"worstDelay":{"flightNumber":"AI-915","delayMinutes":75}},"attention":[{"flightNumber":"AI-475","reason":"Cancelled"},{"flightNumber":"AI-915","reason":"Delayed 75 min"}],"meta":{"from":"2026-12-15T00:00:00.000Z","to":"2026-12-16T00:00:00.000Z","generatedAt":"2026-12-15T06:54:58.534Z"}}

# make changes, then read the report
$ curl -s -X PATCH -H 'x-api-key: dev-ops-key' -H 'content-type: application/json' -d '{"gate":"16"}' localhost:39102/api/flights/AI-503/gate | jq -c '{status: .data.status, gate: .data.gate, meta}'
{"status":"DELAYED","gate":"16","meta":{"previousGate":"12","notificationsQueued":4}}
$ curl -s -X PATCH -H 'x-api-key: dev-ops-key' -H 'content-type: application/json' -d '{"status":"DELAYED","delayMinutes":130}' localhost:39102/api/flights/AI-173/status | jq -c '{flightNumber: .data.flightNumber, status: .data.status, delayMinutes: .data.delayMinutes}'
{"flightNumber":"AI-173","status":"DELAYED","delayMinutes":130}
$ curl -s -H 'x-api-key: dev-ops-key' 'localhost:39102/api/reports/shift-handover' | jq -c '.data'
{"flights":{"total":20,"departed":3,"delayed":5,"cancelled":1,"worstDelay":{"flightNumber":"AI-173","delayMinutes":130}},
 "gateChanges":1,"opsAlerts":{"INFO":0,"WARNING":0,"CRITICAL":1},
 "notifications":{"byKind":{"GATE_CHANGE":4,"DELAY":0,"CANCELLATION":0,"BOARDING":0},"failed":0},
 "attention":[{"flightNumber":"AI-475","reason":"Cancelled"},{"flightNumber":"AI-173","reason":"Critical alert"},{"flightNumber":"AI-915","reason":"Delayed 75 min"}]}

$ curl -s -i -H 'x-api-key: dev-ops-key' 'localhost:39102/api/reports/shift-handover?format=text'
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8

SHIFT HANDOVER 2026-12-14T22:54:59.636Z to 2026-12-15T06:54:59.636Z (UTC)
Generated 2026-12-15T06:54:59.636Z

FLIGHTS
  Total: 20
  Departed: 3
  Delayed: 5
  Cancelled: 1
  Worst delay: AI-173 (130 min)

GATE CHANGES
  1

OPS ALERTS
  INFO: 0
  WARNING: 0
  CRITICAL: 1

NOTIFICATIONS
  GATE_CHANGE: 4
  DELAY: 0
  CANCELLATION: 0
  BOARDING: 0
  Failed: 0

ATTENTION
  AI-475 - Cancelled
  AI-173 - Critical alert
  AI-915 - Delayed 75 min

# window in the past: event counts 0, attention still lists the CURRENT problem flights
$ curl -s -H 'x-api-key: dev-ops-key' 'localhost:39102/api/reports/shift-handover?from=2026-12-01T00:00:00Z&to=2026-12-02T00:00:00Z' | jq -c '.data | {gateChanges, opsAlerts, notifications, attention}'
{"gateChanges":0,"opsAlerts":{"INFO":0,"WARNING":0,"CRITICAL":0},"notifications":{"byKind":{"GATE_CHANGE":0,"DELAY":0,"CANCELLATION":0,"BOARDING":0},"failed":0},"attention":[{"flightNumber":"AI-475","reason":"Cancelled"},{"flightNumber":"AI-173","reason":"Delayed 130 min"},{"flightNumber":"AI-915","reason":"Delayed 75 min"}]}

# errors
$ curl -s -i 'localhost:39102/api/reports/shift-handover'                                      # no key
HTTP/1.1 401 Unauthorized
{"error":{"code":"UNAUTHORIZED","message":"Missing or invalid API key"}}
$ curl -s -i -H 'x-api-key: dev-ops-key' 'localhost:39102/api/reports/shift-handover?from=2026-12-16T08:00:00Z&to=2026-12-16T00:00:00Z'
HTTP/1.1 400 Bad Request
{"error":{"code":"VALIDATION_ERROR","message":"Request validation failed","details":[{"path":"from","message":"from must be before to"}]}}
$ curl -s -i -H 'x-api-key: dev-ops-key' 'localhost:39102/api/reports/shift-handover?from=2026-12-16T00:00:00Z&to=2026-12-17T00:00:01Z'
HTTP/1.1 400 Bad Request
{"error":{"code":"VALIDATION_ERROR","message":"Request validation failed","details":[{"path":"from","message":"The window must not exceed 24 hours"}]}}
$ curl -s -i -H 'x-api-key: dev-ops-key' 'localhost:39102/api/reports/shift-handover?from=yesterday'
HTTP/1.1 400 Bad Request
{"error":{"code":"VALIDATION_ERROR","message":"Request validation failed","details":[{"path":"from","message":"Invalid datetime"}]}}
$ curl -s -i -H 'x-api-key: dev-ops-key' 'localhost:39102/api/reports/shift-handover?format=xml'
HTTP/1.1 400 Bad Request
{"error":{"code":"VALIDATION_ERROR","message":"Request validation failed","details":[{"path":"format","message":"Invalid enum value. Expected 'json' | 'text', received 'xml'"}]}}
```

### Tests added (`tests/shiftHandover.test.ts`, 36)
- authentication: requires an API key; rejects a missing key before validating the query
- report content:
  - returns the BRD example for the seed day
  - counts flights by current status for a window covering the seed day (AC1)
  - defaults to the 8 hours up to now when from and to are omitted
  - defaults from to 8 hours before an explicit to
  - defaults to to now when only from is given
  - counts a gate change inside the window and the passengers notified about it (AC2)
  - raises a CRITICAL alert and lists the flight in attention after a 130 minute delay (AC3)
  - counts every alert severity
  - lists a cancelled flight with a critical alert once, as Cancelled
  - sorts attention by severity and then numerically by flight number
  - does not flag a delay under 60 minutes or a delayed flight that already departed
  - reports the worst delay among flights that did not cancel, lower flight number first on a tie
  - returns a null worstDelay when no flight is delayed
- window:
  - returns zero event counts for a window outside any event time but still lists current problem flights (AC4)
  - includes events on both window boundaries
  - allows a window of exactly 24 hours
- validation (AC5), 12 `it.each` cases, each a `400 VALIDATION_ERROR`: from after to; from equal to to; 24 h + 1 s; bad `from`; bad `to`;
  timestamp without a zone; non-UTC offset; date without a time; `from` more than 24 h before the default `to`; `from` in the future when
  `to` is omitted; `format=xml`; empty `format`
- validation: does not echo the report in an error
- text format (AC6): returns text/plain with the five headings in order; says nothing is outstanding when attention is empty (FR-11); serves JSON for `format=json` and when omitted
- notifications: counts failed notifications (failing senders, `queueOptions {maxAttempts:1}`, `await queue.drain()`)
- privacy (AC7): never includes passenger names, PNRs, emails or phone numbers (values read from the repository at run time)

### BRD CORRECTIONS
1. **Window bounds are not defined; AC2 only works with inclusive bounds.** With the fixed test clock, the gate change happens at exactly `now`, which is also the default `to`.
   - Old (FR-5, FR-6, FR-7): "... whose `occurredAt` is inside the window." / "... whose `createdAt` is inside the window." / "... whose `createdAt` is inside the window."
   - Same ambiguity for the FR-8 "CRITICAL alert in the window" clause.
   - New: "... whose `occurredAt` (resp. `createdAt`) is inside the window, bounds inclusive: `from <= t <= to`."
2. **`worstDelay` "or `null`" is ambiguous.**
   - Old (FR-4): "`worstDelay` (`{ flightNumber, delayMinutes }` for the largest `delayMinutes` among non-cancelled flights, or `null`)"
   - New: "`worstDelay` (`{ flightNumber, delayMinutes }` for the largest `delayMinutes` among non-cancelled flights with `delayMinutes > 0`; the lowest flight number wins a tie; `null` when no such flight exists)."
3. **The reason for a critical alert is never given** (the example shows only `Cancelled` and `Delayed 75 min`), and "sorted by flight number" is not defined for numbers of different length.
   - Old (FR-8): "Sorted by that severity, then by flight number."
   - New: "Reasons are exactly `Cancelled`, `Critical alert`, and `Delayed <n> min`. Sorted by that severity, then by flight number in numeric order (AI-503 before AI-2415)."
4. **"valid timestamps" needs a format.**
   - Old (FR-3): "both must be valid timestamps, `from` must be before `to`, the window must not exceed 24 hours."
   - New: "both must be valid ISO-8601 UTC timestamps ending in `Z` (offsets and date-only values are rejected), `from` must be before `to`, the window must not exceed 24 hours. The check applies to the effective window after the FR-2 defaults, so `?from=<more than 24 h ago>` alone is a `400`."
5. **DELAY and BOARDING notifications never occur today.** `FlightService` enqueues only `CANCELLATION` (on cancel) and `GateChangeService` only `GATE_CHANGE`; nothing creates `DELAY` or `BOARDING` notifications, so those two counters are always `0`. An attendee who delays a flight and expects `DELAY` > 0 will think the report is wrong.
   - Old (FR-7): "`byKind` (counts per `GATE_CHANGE`, `DELAY`, `CANCELLATION`, `BOARDING`, always all four keys)"
   - New: append "(in the current code base only `GATE_CHANGE` and `CANCELLATION` are ever created, so `DELAY` and `BOARDING` are `0`; they stay in the contract)."
6. **AC7 reads as forbidding any privacy test.**
   - Old: "No test asserts, and no response contains, any passenger name or PNR."
   - New: "No test hard-codes a passenger name or PNR as an expected value, and no response contains one. The privacy test reads passenger values from the repository at run time and asserts they are absent from both the JSON and the text report."
7. **Text layout is unspecified** (FR-10 / FR-11 / AC6). Suggested wording: "Each section starts with its heading on its own line (`FLIGHTS`, `GATE CHANGES`, `OPS ALERTS`, `NOTIFICATIONS`, `ATTENTION`). When `attention` is empty the `ATTENTION` section is the single line `ATTENTION: nothing outstanding`." (AC6 should then say "contains all five headings, `ATTENTION` possibly followed by `: nothing outstanding`".)
8. **Nit, not wrong:** section 1 gives shift changes at 06:00 / 14:00 / 22:00 **IST**, but the example window is `00:00Z`-`08:00Z`. IST shift boundaries are 00:30Z, 08:30Z and 16:30Z. The report is UTC; a duty manager asking for the 06:00 IST shift would pass `from=...T00:30:00.000Z`.

Verified against the seed: `total 20, departed 3, delayed 4, cancelled 1, worstDelay AI-915 / 75`; the example `attention` (AI-475, AI-915);
the seed has no gate changes, alerts or notifications, so every seed-day counter is `0`.

---

## 03. Bug: on-time stats count cancelled flights as on time

### Files changed
- `src/services/delayCalculator.ts`: `isOnTime()` is false for a cancelled flight; `computeOnTimeStats()` counts `operated = total - cancelled` and uses it for `onTimePercentage` and `averageDelayMinutes`.
- `tests/delayCalculator.test.ts`: new cases; the seeded-day case now asserts the full object.
- `tests/flights.test.ts`: one HTTP test for `GET /api/stats/on-time` on the seed data.
- `docs/openapi.yaml`: rule stated in the endpoint description and on each `OnTimeStats` field.
- `README.md`: short note in the endpoint-table row.

### Real curl output
```
# BEFORE the fix (pristine code): the cancelled AI-475 is counted as on time
$ curl -s -i localhost:39203/api/stats/on-time | sed -n '1p;/^{/p'
HTTP/1.1 200 OK
{"data":{"total":20,"onTime":15,"delayed":5,"cancelled":1,"onTimePercentage":75,"averageDelayMinutes":10}}

# AFTER the fix
$ curl -s -i localhost:39103/api/stats/on-time | sed -n '1p;/^{/p'
HTTP/1.1 200 OK
{"data":{"total":20,"onTime":14,"delayed":5,"cancelled":1,"onTimePercentage":73.7,"averageDelayMinutes":10}}

# cancel AI-173 (on time before) through the API: total stays 20, onTime 13, 13 / 18 = 72.2
$ curl -s -X PATCH -H 'x-api-key: dev-ops-key' -H 'content-type: application/json' -d '{"status":"CANCELLED"}' localhost:39103/api/flights/AI-173/status   # 200
$ curl -s localhost:39103/api/stats/on-time
{"data":{"total":20,"onTime":13,"delayed":5,"cancelled":2,"onTimePercentage":72.2,"averageDelayMinutes":11}}

# the endpoint is public and has no parameters, so the related auth/validation cases are on the neighbouring write endpoint
$ curl -s -i localhost:39103/api/stats/on-time/yesterday | sed -n '1p;/^{/p'
HTTP/1.1 404 Not Found
{"error":{"code":"NOT_FOUND","message":"No route for GET /api/stats/on-time/yesterday"}}
$ curl -s -i -X PATCH -H 'content-type: application/json' -d '{"status":"CANCELLED"}' localhost:39103/api/flights/AI-805/status | sed -n '1p;/^{/p'
HTTP/1.1 401 Unauthorized
{"error":{"code":"UNAUTHORIZED","message":"Missing or invalid API key"}}
$ curl -s -i -X PATCH -H 'x-api-key: dev-ops-key' -H 'content-type: application/json' -d '{"status":"EXPLODED"}' localhost:39103/api/flights/AI-805/status | sed -n '1p;/^{/p'
HTTP/1.1 400 Bad Request
{"error":{"code":"VALIDATION_ERROR","message":"Request validation failed","details":[{"path":"status","message":"Invalid enum value. Expected 'SCHEDULED' | 'BOARDING' | 'DELAYED' | 'DEPARTED' | 'CANCELLED' | 'ARRIVED', received 'EXPLODED'"}]}}
```

### Tests added (5)
- `tests/delayCalculator.test.ts`
  - never treats a cancelled flight as on time
  - computes stats when no flight is cancelled
  - keeps a cancelled flight out of on time, delayed, the percentage and the average (one cancelled flight, with leftover `delayMinutes: 90`)
  - returns zero percentage and average when every flight is cancelled
  - (changed) computes on-time stats for the seeded day: now `toEqual({ total: 20, onTime: 14, delayed: 5, cancelled: 1, onTimePercentage: 73.7, averageDelayMinutes: 10 })`, with a comment explaining the old 15 / 75%
  - (already present, still passing) returns zeros for an empty list
- `tests/flights.test.ts`
  - does not count the cancelled flight as on time in the on-time stats

### BRD CORRECTIONS
1. **"Any other test that asserted the old numbers is updated" is vacuous.** No existing test asserts `onTime` or `onTimePercentage` (the seeded-day test asserts only `total`, `delayed`, `cancelled`, `averageDelayMinutes`, all unchanged).
   - Old: "Any other test that asserted the old numbers is updated, with a comment explaining why."
   - New: "The seeded-day test in `tests/delayCalculator.test.ts` is extended to assert the corrected `onTime` (14) and `onTimePercentage` (73.7), with a comment explaining the old values (15 / 75)."
2. **The expected result omits `averageDelayMinutes`, and the average fix is invisible on the seed.** The old code gave 190 / 20 = 9.5 → 10; the new code gives 190 / 19 = 10.0 → 10.
   - Old: "`total: 20`, `onTime: 14`, `delayed: 5`, `cancelled: 1`, `onTimePercentage: 73.7`."
   - New: "`total: 20`, `onTime: 14`, `delayed: 5`, `cancelled: 1`, `onTimePercentage: 73.7`, `averageDelayMinutes: 10` (unchanged by this fix on the seed data, so rule 3 must be covered by unit tests with a cancelled flight that has a non-zero `delayMinutes`)."
3. **"operated" is loose.** Read literally ("flights that actually operated", "if no flight operated") it could mean flights that already departed (3 on the seed, not 19), which contradicts rule 2's formula.
   - Old: "only **14** flights that actually operated were within 15 minutes of schedule" and "If no flight operated, it is `0`."
   - New: "only **14** flights that did not cancel were within 15 minutes of schedule" and "If every flight is cancelled (or the list is empty), it is `0`."

Verified: before the fix the live API shows `onTime: 15` / `75`; after it, `onTime: 14`, `onTimePercentage: 73.7`, `delayed: 5`, `cancelled: 1`, `total: 20`.

---

## Where a workshop attendee is likely to get stuck
- **01, AC6** (change 45 → 30): the constant cannot be mutated from a test. Point them at the spy / PATCH-parity approach (correction 2).
- **01, FR-8:** is `availableOnly=false` valid? (correction 1)
- **01:** the real server shows today's UTC date, not `2026-12-16`; only the tests use the fixed date. Expect "my timestamps differ from the BRD".
- **02, AC2 / AC3:** exclusive end-of-window comparison makes `gateChanges` `0` with the default window and the fixed clock (correction 1).
- **02:** the reason text for a critical alert and the numeric flight-number sort (correction 3); `DELAY` notifications never appear (correction 5).
- **02, AC7:** an attendee may refuse to write a privacy test (correction 6).
- **02:** `meta.generatedAt` must come from the injected clock, not `new Date()`, or tests that pin it fail.
- **03:** the average does not change on the seed (correction 2), so an attendee who only checks the seeded curl sees no difference for `averageDelayMinutes`.
- **03:** a cancelled flight can keep a non-zero `delayMinutes` (a flight delayed then cancelled), which is the case the average must exclude.
- **All:** auth runs before validation, so a missing key with bad input is `401`, not `400`.
