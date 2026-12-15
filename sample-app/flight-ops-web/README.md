# flight-ops-web

Passenger-facing flight status web app for **Air India Flight Ops** (a fictional demo used in GitHub Copilot sessions).
It shows today's departures from Delhi (DEL, Terminal 3) with live status, gates, delays and an event timeline for
each flight.

Built with Vite, React 18, TypeScript (strict), React Router v6 and plain CSS modules.

## Features

| Route                    | What it does                                                                                   |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| `/`                      | Departures board: on-time stats, search/status/gate filters, flight cards, 30 s auto-refresh   |
| `/flights/:flightNumber` | Flight detail: status header, scheduled vs estimated times (IST), gate, aircraft, event timeline |
| `/track`                 | Track a flight by flight number (`AI-` + 2–4 digits) and travel date                             |

All timestamps are stored and exchanged in **UTC**; the UI converts them to **IST (Asia/Kolkata)** in
`src/utils/time.ts`.

## Getting started

Requires Node 22+ (see `.nvmrc`).

```bash
npm install
npm run dev          # http://localhost:5173
```

| Script               | Description                                         |
| -------------------- | --------------------------------------------------- |
| `npm run dev`        | Vite dev server on port 5173 (proxies `/api`)       |
| `npm run build`      | Type-check (`tsc -b`) and build to `dist/`          |
| `npm run preview`    | Serve the production build                          |
| `npm test`           | Unit/component tests (Vitest + Testing Library)     |
| `npm run test:e2e`   | Playwright UI tests (chromium); starts the dev server |
| `npm run lint`       | ESLint (typescript-eslint + react-hooks)            |
| `npm run typecheck`  | TypeScript project build, no emit                   |

First-time Playwright setup: `npx playwright install chromium`.

## Talking to flight-ops-api

The companion API (`flight-ops-api`) runs on `http://localhost:3000`. The Vite dev server proxies every `/api/*`
request to it, so the browser only ever calls same-origin `/api/...` URLs.

| Endpoint                                                      | Used by                 |
| ------------------------------------------------------------- | ----------------------- |
| `GET /api/flights?status=&gate=&destination=&q=`              | Departures board        |
| `GET /api/flights/:flightNumber`                              | Flight detail, Track    |
| `GET /api/flights/:flightNumber/events`                       | Flight detail timeline  |
| `GET /api/stats/on-time`                                      | Stats bar               |

All HTTP calls live in `src/api/client.ts`; types mirror the API contract in `src/api/types.ts`.

### Offline mock fallback

If the API cannot be reached (network error, timeout, or a 5xx from the dev proxy), the client transparently falls
back to `src/api/mockData.ts`, which builds full `Flight` objects from `src/api/seed-flights.json` (the same seed the
API uses) for the current operating day, plus synthetic events and computed on-time stats. A small
**"Offline demo data"** pill appears in the header whenever mock data is shown. API 4xx responses (e.g. 404 for an
unknown flight) are *not* masked by the fallback.

When the API is not running you will see `http proxy error` lines in the Vite terminal — that is expected.

## Project structure

```
src/
  api/          client.ts (fetch + fallback), mockData.ts, seed-flights.json, airports.ts, types.ts
  components/   Layout, FlightCard, DelayBadge, StatusPill, StatsBar, FilterToolbar, FlightTimeline, ...
  hooks/        useFlights (polling), useFlightDetail, data-source context
  pages/        DeparturesBoard, FlightDetail, TrackFlight, NotFound
  utils/        time.ts (UTC → IST), flightFilters.ts, trackValidation.ts, status.ts
  styles/       global.css (design tokens)
tests/e2e/      Playwright specs (board, detail, track, a11y)
```

Unit tests sit next to the code they cover (`*.test.ts[x]`).

## CI

`.github/workflows/ci.yml` runs a single `build-and-test` job on pull requests and pushes to `main`:
lint → typecheck → unit tests → build → Playwright (chromium) e2e tests.
