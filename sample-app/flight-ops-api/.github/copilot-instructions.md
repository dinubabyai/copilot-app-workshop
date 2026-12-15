# flight-ops-api: coding conventions
- TypeScript strict mode. No `any`.
- Build: npm run build   Test: npm test   Lint: npm run lint
- Every new endpoint needs: input validation, a unit test, an OpenAPI entry.
- Times are UTC in storage, IST only in UI formatting.
- Never log passenger names or PNRs.
