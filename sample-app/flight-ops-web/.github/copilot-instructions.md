# Copilot instructions — flight-ops-web

- React 18 + TypeScript in strict mode; never use `any` (prefer precise types or `unknown` + narrowing).
- Commands: `npm run build`, `npm test` (Vitest), `npm run lint`, `npm run typecheck`, `npm run test:e2e` (Playwright, chromium).
- Times are stored and exchanged in UTC (ISO 8601); convert to IST only in UI formatting via `src/utils/time.ts`.
- Every UI change needs a unit test (Vitest + Testing Library) or a Playwright test in `tests/e2e/`.
- Components must be accessible: visible labels or accessible names for every control, WCAG AA colour contrast.
- Never log passenger names, PNRs or other personal data.
