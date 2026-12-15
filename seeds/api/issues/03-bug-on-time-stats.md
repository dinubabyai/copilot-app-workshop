---
title: On-time stats count cancelled flights as on time
labels: api, bug, priority: medium
---
## 🐞 Bug report

| | |
|---|---|
| **Reporter** | Operations analyst |
| **Used in workshop module** | 4 — Cloud agent (assign to Copilot from GitHub) |

### What happens

The departures board shows **75% on time**, but AI-475 (DEL → PNQ) is **cancelled** and is being counted as on time.

### Steps to reproduce

```bash
npm run dev            # terminal 1
curl localhost:3000/api/stats/on-time    # terminal 2
```

`onTime` is `15`, but only **14** flights that did not cancel were within 15 minutes of schedule.

### Business rules (the agreed definition)

1. A **cancelled flight is never "on time"** and never "delayed" — it only counts as `cancelled`.
2. `onTimePercentage` = `onTime` ÷ (`total` − `cancelled`), rounded to one decimal. If every flight is cancelled (or the list is empty), it is `0`.
3. `averageDelayMinutes` is the average `delayMinutes` over flights that **did not cancel**, rounded to the nearest minute (`0` if none).
4. `total` still counts every flight, including cancelled ones.

### Expected result with the seed data

`total: 20`, `onTime: 14`, `delayed: 5`, `cancelled: 1`, `onTimePercentage: 73.7`, `averageDelayMinutes: 10` (unchanged by the fix on this data, so the unit tests below are what protect rule 3).

### Acceptance criteria

- [ ] `computeOnTimeStats` in `src/services/delayCalculator.ts` implements the four rules above.
- [ ] Unit tests in `tests/delayCalculator.test.ts` cover: no cancelled flights, one cancelled flight, **all** flights cancelled (no division by zero), and an empty list.
- [ ] The seeded-day endpoint test in `tests/flights.test.ts` is extended to assert `onTime: 14` and `onTimePercentage: 73.7`, with a comment explaining the old `15` / `75`.
- [ ] `docs/openapi.yaml` description of `/api/stats/on-time` states the rule.
- [ ] `npm run lint && npm run typecheck && npm test && npm run build` pass.
