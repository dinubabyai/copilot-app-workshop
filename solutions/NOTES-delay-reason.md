# Reference solutions: delay reason (API-003 / WEB-004) and mobile overlap bug

Validated against the pristine snapshots in `sample-app/flight-ops-api` and `sample-app/flight-ops-web`.
Everything below is real output from runs on this machine (Node 25.5, Dec 2026 seed dates).

| Issue | Patch | Applies to pristine (`git apply --check`) | lint / typecheck / test / build | Playwright |
|---|---|---|---|---|
| A. API BRD FOPS-API-003 | `api-004-delay-reason.patch` (13 files, +269/-17) | OK | all pass, 73 tests (was 57) | n/a |
| B. Web BRD FOPS-WEB-004 | `web-001-delay-reason.patch` (13 files, +90/-5 in existing files plus 4 new files) | OK (alone, and after the C patch) | all pass, 72 tests (was 49) | alone: 4 fail (bug C, see below). Stacked on C: **27 passed, 1 skipped** |
| C. Web bug mobile overlap | `web-002-mobile-overlap.patch` (2 files) | OK (alone, before B, after B) | all pass, 49 tests | new spec: **8 FAIL before the fix, 13 PASS after**. Full suite: 20 passed, 1 skipped |

**Apply order for web:** `web-001` and `web-002` are independent. (The first draft of `web-001` also asserted that the badge and the gate do not overlap, which only passes with `web-002`; the BRD and the patch were relaxed so the reason line is checked against the badge and gate only. See BRD CORRECTIONS B1.)

Notes on how the references were validated:
- Playwright ran on private ports with throw-away configs that are not in the patches. Run `npm run test:e2e` with **no API on port 3000**; the e2e tests rely on the offline demo data (see B5).
- Dependencies were installed once per snapshot with `npm ci`; no repository files besides the patches were changed.

---

## A. API: BRD FOPS-API-003 (delay reason)

### Files changed
| File | Change |
|---|---|
| `src/domain/types.ts` | `DELAY_REASONS`, `DelayReason`, `Flight.delayReason: DelayReason \| null` |
| `src/routes/schemas.ts` | `statusUpdateBody.delayReason` (`z.enum`) plus a refine (only with `DELAYED`, path `delayReason`); `delayReason` in the flight list filter query |
| `src/store/repositories.ts` | `FlightFilter.delayReason` and filtering |
| `src/services/flightService.ts` | `delayReason = DELAYED ? (update.delayReason ?? flight.delayReason) : null`; ` (reason: X)` suffix on the `DELAY_UPDATED` event and the ops alert; `delayReason` in `flight.status_updated` and `ops.delay_alert` log lines (no passenger data) |
| `src/store/migrations/004_delay_reason.ts` (new), `migrations/index.ts` | `up` backfills `delayReason: null` on every flight; `down` deletes the field |
| `src/data/seed-flights.json`, `src/data/seed.ts` | reasons on AI-503 WEATHER, AI-2803 LATE_INBOUND, AI-915 ATC, AI-127 TECHNICAL (all others `null`); the seeded timeline message carries `(reason: X)` |
| `docs/openapi.yaml`, `README.md` | `DelayReason` schema, `Flight.delayReason`, request body field, list filter parameter, doc table |

Readers and writers of `Flight` checked: service, repository filter, snapshot load (via migrations), seed builder, routes, OpenAPI, README, tests.

### Tests added (57 -> 73)
- `tests/flightStatus.test.ts`, `describe('delay reason')` (7 tests): stores, returns, timeline and ops alert; old clients get `null` and the old messages; rejects reason unless DELAYED; rejects unknown and `null`; keeps the reason on a repeated DELAYED without one even with a smaller delay; replaces it when given; logs it.
- `tests/flights.test.ts` (4 tests): `delayReason` always present, seeded on 4 flights and `null` elsewhere; filter; invalid filter -> 400; single-flight GET.
- `tests/migrations.test.ts`, `describe('migration 004_delay_reason')` (3 tests): `up` backfills every flight; `down` removes the field and `up` round-trips with no flight lost; a v3 snapshot loads and migrates on startup.

Existing tests that legitimately changed:
1. `tests/migrations.test.ts`: the assertions on the applied/rolled-back lists now expect `up:4_delay_reason` / `down:4_delay_reason`.
2. `tests/flights.test.ts`: `/api/health` `schemaVersion` 3 -> 4. **The BRD does not mention this one** (BRD CORRECTIONS A1).

Mutation check: removing the reset rule, the schema refine or the backfill made 6 tests fail; all restored.

### Real captured output (API on a free port, header `x-api-key: dev-ops-key`)
```
GET /api/flights/AI-503   -> "status":"DELAYED","delayMinutes":40,"delayReason":"WEATHER"
GET /api/flights/AI-101   -> "delayReason":null

PATCH /api/flights/AI-173/status {"status":"DELAYED","delayMinutes":45,"delayReason":"CREW"}
  -> 200  "status":"DELAYED","delayMinutes":45,"delayReason":"CREW"
  event: "Departure delayed by 45 minutes (reason: CREW)"
  ops alert: "AI-173 DEL-SFO delayed 45 min (was 0) (reason: CREW). New ETD 07:00 UTC, gate 17."

PATCH /api/flights/AI-805/status {"status":"BOARDING","delayReason":"CREW"}
  -> 400 {"error":{"code":"VALIDATION_ERROR","message":"Request validation failed","details":[{"path":"delayReason","message":"delayReason is only allowed when status is DELAYED"}]}}

PATCH ... {"status":"DELAYED","delayMinutes":30,"delayReason":"RAIN"}
  -> 400 details: Invalid enum value. Expected 'WEATHER' | 'ATC' | 'TECHNICAL' | 'CREW' | 'LATE_INBOUND', received 'RAIN'

GET /api/flights?delayReason=WEATHER -> [AI-503] (count 1)
GET /api/flights?delayReason=RAIN    -> 400

AI-503 -> BOARDING: delayReason null afterwards (delayMinutes unchanged at 40, existing behaviour)
AI-915 DELAYED 30 min without a reason: still "ATC";
  events: ['Flight scheduled','Departure delayed by 75 minutes (reason: ATC)','Departure delayed by 30 minutes (reason: ATC)']
GET /api/health -> {"status":"ok","schemaVersion":4}
```
Log lines `flight.status_updated` and `ops.delay_alert` contain `delayReason` and no passenger data.

v3 snapshot flow (AC5 / FR-7):
```
npm run db:migrate -- .data/v3.json 3  -> {"schemaVersion":3,"applied":["down:4_delay_reason"]}   (20 flights, none with delayReason)
DATA_FILE=.data/v3.json boot            -> db.migrated {"applied":["up:4_delay_reason"]}, schemaVersion 4, AI-503 delayReason null
SIGTERM                                 -> snapshot re-saved as schemaVersion 4
```

### BRD CORRECTIONS (API)
**A1 (wrong).** BRD section 7, last bullet:
- OLD: `Existing tests that assert the exact list of migrations (see `tests/migrations.test.ts`) must be updated — a new migration changes those lists.`
- NEW: `Existing tests that assert the migration lists or the schema version must be updated: `tests/migrations.test.ts` (applied/rolled-back lists become `up:4_delay_reason` / `down:4_delay_reason`) and `tests/flights.test.ts` (`/api/health` reports `schemaVersion: 4` instead of `3`).`

**A2 (imprecise contract).** BRD section 5, third example:
- OLD: `// 400  { "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [ { "path": "delayReason" } ] } }`
- NEW: `// 400  { "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed", "details": [ { "path": "delayReason", "message": "delayReason is only allowed when status is DELAYED" } ] } }`
  (every `details` item is `{path, message}`; the shape comes from the shared error handler.)

**A3 (ambiguous, ops alert text).** FR-6:
- OLD: `...and the ops alert message include the reason when there is one, e.g. `Departure delayed by 40 minutes (reason: WEATHER)`.`
- NEW: append: `The ops alert gets the same ` (reason: X)` suffix right after `(was N)`, e.g. `AI-173 DEL-SFO delayed 45 min (was 0) (reason: CREW). New ETD 07:00 UTC, gate 17.`; with no reason both messages are unchanged.`

**A4 (ambiguous, FR-5 gaps).** FR-5, append:
- NEW: `A repeated DELAYED update with the same delayMinutes and a new reason updates the stored reason but writes no new DELAY_UPDATED event or ops alert (existing "delay unchanged" behaviour). `delayReason: null` is rejected with 400; there is no way to clear a reason while the flight stays DELAYED.`

**A5 (ambiguous, round trip).** Section 7, first bullet:
- OLD: `` `down` migration followed by `up` must round-trip without losing flights.``
- NEW: `` `down` migration followed by `up` must round-trip without losing flights; reasons are dropped by `down`, so after `up` every `delayReason` is `null`.``

Other BRD statements verified as correct: FR-1..FR-10 values, seeded reasons, allowed transitions (DELAYED can only go to DELAYED/BOARDING/CANCELLED, so "to BOARDING or CANCELLED" is complete), AC1-AC6.

### Where attendees get stuck (API)
- `tests/flights.test.ts` health `schemaVersion` 3 -> 4 fails right after registering the migration, and the BRD does not warn about it.
- `down` does `delete flight.delayReason`, which strict TS rejects on a required property. Type the `down` input as a legacy shape (`Omit<Flight, 'delayReason'>` or `Partial`).
- zod refine ordering and `path`: the `delayReason` refine must set `path: ['delayReason']` or the error path is empty.
- Forgetting the seed, `seed.ts` timeline text, or OpenAPI/README (AGENTS.md says every reader and writer).
- A reason-only change (same minutes) writes no event or alert (A4).
- Pre-existing flaky test, not caused by this change: `tests/gateChange.test.ts` "notifies every passenger on the flight" (`sleep(23)` plus `retry: 2`) failed once in about 35 runs. It is the seeded `api/issues/06-flaky-test.md`.

---

## B. Web: BRD FOPS-WEB-004 (delay reason card)

### Files changed
| File | Change |
|---|---|
| `src/api/types.ts` | `DelayReason`, optional `Flight.delayReason?: DelayReason \| null` |
| `src/utils/delayReason.ts` (new) | `delayReasonLabel(reason)` with a `Record<DelayReason,string>` and `Object.hasOwn`, so `constructor`, `toString`, `__proto__` give `undefined` |
| `src/api/seed-flights.json`, `src/api/mockData.ts` | AI-503 WEATHER, AI-2803 LATE_INBOUND, AI-915 ATC, AI-127 TECHNICAL; `buildFlight` sets `delayReason: seed.delayReason ?? null` |
| `src/components/FlightCard.tsx` + `.module.css` | `<span data-testid="delay-reason">Reason: {label}</span>` inside `.head` only when `isDelayed` (same condition as the badge) and the label is known |
| `src/pages/FlightDetail.tsx` + `.module.css` | the same element in the hero status header (`--color-gold-soft` on the dark hero) |

Reason text colour on cards is `--color-text-secondary` (about 7:1 on white). The reason is text, not colour alone.

### Tests added (49 -> 72 unit, plus e2e)
- `src/utils/delayReason.test.ts`: five exact labels; `null`, `undefined`, `"RAIN"`, `constructor`, `__proto__` -> `undefined`.
- `src/components/FlightCard.test.tsx` (`delay reason`): WEATHER shows `Reason: Weather`; mock AI-915 shows `Reason: Air traffic control`; delayed with `null`, `undefined` or `'RAIN'` -> no `delay-reason`; non-delayed flight never; cancelled flight never.
- `src/api/mockData.test.ts`: the four seeded reasons, AI-101 is `null`.
- `src/pages/FlightDetail.test.tsx` (new): AI-503 shows `Reason: Weather`, AI-439 nothing.
- `tests/e2e/delay-reason.spec.ts` (new): board shows the four reasons and no reason on AI-111 (AC3); `/flights/AI-503` (AC5); axe `color-contrast` on the reason element (board and detail); four width tests (320/375/390/480): reason, badge and gate all visible and none of reason/badge, reason/gate, badge/gate intersect (AC4/FR-8).

### Results
- Alone on pristine: lint, typecheck, `npm test` (72), build all pass. Playwright: 10 passed, 1 skipped (existing a11y `test.fixme`), **4 failed**: only the four width tests, each at the badge-vs-gate assertion (the reason pairs pass at every width). That is bug C, not B.
- Stacked (C then B), fresh copy from the patches: lint, typecheck, 72 tests, build pass; `npx playwright test`: **27 passed, 1 skipped**.

### Live end-to-end (API solution + web dev server)
API solution on port 39310, web dev server on 39311 proxying `/api` to it (`curl http://127.0.0.1:39311/api/flights/AI-503` returned `"delayReason":"WEATHER"`). Browser (Chromium, 390 px) result:
```
offline pill count: 0                      (live data, not the mock fallback)
AI-503 reason: Reason: Weather
AI-915 reason: Reason: Air traffic control
AI-2803 reason: Reason: Late inbound aircraft
AI-127 reason: Reason: Technical
AI-111 reason: (none)
PATCH AI-173 -> 200 (DELAYED 45, CREW) ; after reload AI-173 reason: Reason: Crew
detail /flights/AI-503 reason: Reason: Weather ; offline pill count: 0
```
Both servers were stopped by PID.

### BRD CORRECTIONS (web BRD)
**B1 (impossible as written).** Section 6 AC4 and FR-8 require the delay badge and the gate number not to intersect, but on the pristine code they overlap at every width up to and including 480 px (bug C). B cannot meet AC4 without C.
- OLD (header): `| **Depends on** | The **API repo's** issue *BRD FOPS-API-003: Delay reason on the flight status endpoint* |`
- NEW: `| **Depends on** | The **API repo's** issue *BRD FOPS-API-003...* (contract) and the web issue *Bug: delay badge overlaps the gate number on mobile* (must be merged first; AC4 cannot pass without it) |`
- OLD (section 2): `No layout regressions on phones (see the separate mobile-overlap bug issue).`
- NEW: `No layout regressions on phones. The mobile-overlap bug (badge on top of the gate number at 480 px and below) is pre-existing and must be fixed first; AC4 checks its result.`
- Alternative if the issues must stay independent, AC4 OLD: `...are all visible and their bounding boxes do not intersect.` NEW: `...are all visible, and the reason's bounding box does not intersect the delay badge or the gate number.`

**B2 (ambiguous).** FR-4:
- OLD: `...shows the same `Reason: <label>` in the status header for a delayed flight.`
- NEW: `...shows the same `Reason: <label>` (also `data-testid="delay-reason"`) in the status header for a delayed flight.`

**B3 (inconsistent).** AC4:
- OLD: `Playwright: at a 390 px viewport the AI-503 reason...`
- NEW: `Playwright: at 320, 375, 390 and 480 px viewports the AI-503 reason...` (FR-8 lists all four widths).

**B4 (clarification).** FR-5, append: `The mock timeline event messages are unchanged (they do not include the reason; the API seed timeline does).` (A real difference between mock and API data that an attendee could be asked about.)

**B5 (running the e2e).** AC3 says "on `/` with the offline data". That only holds when nothing answers on the proxy target (port 3000). With an old API running there, AI-503 has no reason and AC3 fails. NEW note for section 6: `Run npm run test:e2e with the API stopped.`

### Where attendees get stuck (web)
- AC4 failing on the badge-gate pair even though the reason itself is fine (bug C).
- `delayReasonLabel` with a plain object lookup returns inherited properties for `constructor`/`toString` (FR-2 "unknown -> undefined"); use `Object.hasOwn`.
- Using the muted `#a3a3a3` text colour for the reason fails FR-7 (4.5:1). The same colour is already used by `.airport` and the time labels (pre-existing, out of scope; the `a11y` e2e is a `test.fixme` from seeded issue `web/issues/03-a11y.md`).
- `isDelayed` must match the badge condition (`delayMinutes > 0 && status !== 'CANCELLED'`); a cancelled flight with a stale reason must show nothing.
- Vitest uses non-scoped CSS module class names, so unit tests should query by `data-testid`, not class.
- `npm run test:e2e` hits the repo's hard-coded ports 5173/3000 and reuses any server already there.

---

## C. Web bug: delay badge overlaps the gate number on mobile

### Root cause (the issue's analysis hint is correct)
`.cornerBadge` is `position: absolute; top: 16px; right: 16px`. In `@media (max-width: 480px)` the card's `grid-template-areas` moved the gate into the first row (`'head gate' / 'times times' / 'footer footer'`) and removed `.head`'s `padding-right: 96px`, which is the room the badge needs. Gate and badge therefore share the top-right corner. The query is inclusive, so exactly 480 px is also affected.

### Fix (`src/components/FlightCard.module.css`, 8 lines removed, none added)
Inside `@media (max-width: 480px)` remove the `grid-template-areas` override and the `.head { padding-right: 0 }` rule. Mobile then uses the same grid as desktop (`'head head' / 'times gate' / 'footer footer'`) with the reserved 96 px for the badge; the smaller mobile padding, gap and font size stay.

Measured (all 20 board cards, no card or page overflow at 320/375/390/480/481/1280):
- Card height at <= 480 px: 205 px -> 226 px (the gate now shares the times row), for all cards. 481 px and desktop are unchanged at 238 px.
- Rejected alternative (tried): an in-flow badge in the times row (`'times badge'`) made the "Estimated" time wrap at 320 px for the `+1h 15m` cards (230 px tall, ragged). A separate badge row was considered but not built (extra height for delayed cards only, looks detached).

### Tests added
`tests/e2e/flight-card-mobile.spec.ts` (13 tests): AI-503 and AI-915 at 320/375/390/480: badge and gate bounding boxes do not intersect and both lie inside the card; the board does not scroll sideways at each width; at 1280 px badge and gate are apart.

### Fail before, pass after (real output)
Pristine CSS plus the new spec:
```
8 failed   (AI-503 and AI-915 at 320, 375, 390, 480)  -> each: Expected: false / Received: true   ("delay badge vs gate number")
5 passed   (4 overflow tests + desktop)
```
With the fix: `13 passed (2.6s)`. Full suite with the fix: `20 passed, 1 skipped`. lint, typecheck, 49 unit tests and build pass.

### BRD CORRECTIONS (bug issue)
**C1 (imprecise).** Steps to reproduce:
- OLD: `...open http://localhost:5173 in a browser window narrower than 480 px (or use device emulation at 390 px).`
- NEW: `...open http://localhost:5173 in a browser window 480 px wide or narrower (or use device emulation at 390 px).`

**C2 (scope).** Expected / Steps, step 2:
- OLD: `Look at the **AI-503** card.`
- NEW: `Look at the delayed cards (AI-503, AI-915, AI-2803, AI-127); every delayed card is affected, AI-503 is just the example.`

**C3 (clarification).** Acceptance criterion 2 may be read as only testing at one viewport:
- OLD: `A Playwright test in `tests/e2e/` at a mobile viewport...`
- NEW: `A Playwright test in `tests/e2e/` at 320, 375, 390 and 480 px viewports...` (matches the first criterion).

### Where attendees get stuck (bug)
- The grid areas and the absolute badge live in two different rules; removing only the badge or only the area override is not enough.
- Fixing 390 px but not exactly 480 px (the media query is inclusive).
- A naive `position: static` badge in the times row wraps the estimated time at 320 px.
- Playwright's `toBeVisible()` passes for overlapping elements; the check has to compare bounding boxes.
- Port 5173 may be taken, which makes `playwright test` talk to another dev server.
