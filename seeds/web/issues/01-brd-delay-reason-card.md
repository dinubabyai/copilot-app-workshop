---
title: "BRD FOPS-WEB-004: Show the delay reason on flight cards and the flight page"
labels: web, brd, priority: high, passenger-experience
---
## 📄 Business Requirements Document — FOPS-WEB-004

| | |
|---|---|
| **Requester** | Customer Experience team |
| **Priority** | High |
| **Depends on** | The **API repo's** issue *BRD FOPS-API-003: Delay reason on the flight status endpoint* (the contract). Independent of the separate mobile-overlap bug issue. |
| **Used in workshop module** | 9 — Projects |

### 1. Business context

Passengers can see **that** a flight is delayed (the red `+40 min` badge) but not **why**. The API is gaining a
`delayReason` field (BRD FOPS-API-003). This BRD makes the passenger-facing board show it.

### 2. Objectives and success metrics

- Every delayed flight that has a reason shows it in plain language, on the board and on the flight page.
- The app keeps working against the **old** API and the offline mock (no reason = nothing extra shown).
- No layout regressions on phones: the new reason line must not collide with the delay badge or the gate number. (The existing overlap between the badge and the gate number is a **separate bug**, issue *Bug: delay badge overlaps the gate number on mobile*, and is out of scope here.)

### 3. Scope

**In scope:** types, label mapping, flight card, flight detail header, offline mock data, tests.
**Out of scope:** Hindi translations, changing filters, notifications.

### 4. Functional requirements (MoSCoW)

| ID | Priority | Requirement |
|---|---|---|
| FR-1 | Must | `src/api/types.ts`: add `type DelayReason = 'WEATHER' \| 'ATC' \| 'TECHNICAL' \| 'CREW' \| 'LATE_INBOUND'` and an **optional** `delayReason?: DelayReason \| null` on `Flight` (optional so old API responses still type-check). |
| FR-2 | Must | New helper `src/utils/delayReason.ts` exporting `delayReasonLabel(reason)`: `WEATHER` → **Weather**, `ATC` → **Air traffic control**, `TECHNICAL` → **Technical**, `CREW` → **Crew**, `LATE_INBOUND` → **Late inbound aircraft**. Unknown, `null` or `undefined` → `undefined`. |
| FR-3 | Must | `FlightCard` shows `Reason: <label>` for a flight that is **delayed** (same condition that shows the delay badge) and has a known reason. Otherwise nothing is rendered (no empty element, no "Reason:" text). The element has `data-testid="delay-reason"`. |
| FR-4 | Must | The flight detail page (`/flights/:flightNumber`) shows the same `Reason: <label>` (also `data-testid="delay-reason"`) in the status header for a delayed flight. |
| FR-5 | Must | The offline mock (`src/api/seed-flights.json` and `src/api/mockData.ts`) carries the same reasons as the API seed: **AI-503 `WEATHER`**, **AI-2803 `LATE_INBOUND`**, **AI-915 `ATC`**, **AI-127 `TECHNICAL`**. The mock timeline event messages are unchanged (they do not include the reason; the API's seed timeline does). |
| FR-6 | Must | A reason value the app does not know (a future API version) must **not** crash and must render nothing. |
| FR-7 | Must | The reason is visible text with at least 4.5:1 contrast (WCAG AA); it must not be conveyed by colour alone. |
| FR-8 | Must | On narrow screens (320, 375, 390, 480 px) the reason's bounding box must not intersect the delay badge or the gate number. |

### 5. Non-functional requirements

- React 18 + strict TypeScript, **no `any`**. No new dependencies.
- Follow `.github/copilot-instructions.md`: every UI change needs a Vitest/Testing Library test or a Playwright test.
- Never log passenger data.

### 6. Acceptance criteria

1. Unit test: `delayReasonLabel` returns the exact label for each of the five reasons and `undefined` for `null`, `undefined` and `"RAIN"`.
2. Component test: a delayed card with `delayReason: 'WEATHER'` shows `Reason: Weather`; a delayed card **without** a reason shows no `delay-reason` element; a non-delayed card never shows one; an unknown reason shows nothing.
3. Playwright: on `/` with the offline data, the AI-503 card contains `Reason: Weather` and the AI-915 card contains `Reason: Air traffic control`.
4. Playwright: at 320, 375, 390 and 480 px viewports the AI-503 reason, delay badge and gate number are all visible, and the reason's bounding box does not intersect the delay badge or the gate number.
5. `/flights/AI-503` shows `Reason: Weather`.
6. `npm run lint && npm run typecheck && npm test && npm run build` pass (and `npm run test:e2e` locally if you have Playwright installed; **run it with the API stopped**, because acceptance criterion 3 relies on the offline demo data).

### 7. Definition of done

CI green; PR description contains `Closes #<this issue number>` and links the API pull request it was built against.
