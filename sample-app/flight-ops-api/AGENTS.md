# AGENTS.md: flight-ops-api

Fictional Air India flight-operations API used for GitHub Copilot demos. No real data.

## Layout
- `src/app.ts` wires the Express app; `src/index.ts` starts it (port 3000).
- `src/routes/` HTTP layer. All input is validated with zod schemas in `src/routes/schemas.ts`.
- `src/services/` business logic: `flightService` (status + delay alerts), `gateChangeService`, `notificationQueue` (async fan-out with retries), `delayCalculator`, `passengerService`.
- `src/store/` in-memory database, repositories, numbered migrations (`up`/`down`) and JSON snapshots.
- `src/data/` seed data: 20 DEL departures and deterministic passengers.
- `docs/openapi.yaml` is the API contract. `tests/` holds Vitest + supertest tests.

## Rules
- Write endpoints, manifests and passenger search require the `x-api-key` header (`requireApiKey`).
- Use the existing `NotificationQueue` for anything sent to passengers; don't add new messaging dependencies.
- Schema changes need a migration with backfill and rollback, and every reader of the changed field updated.
- In tests, wait for notifications with `await queue.drain()`, not fixed sleeps.
