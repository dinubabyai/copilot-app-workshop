---
title: Flaky test in the gate-change service
labels: api, priority: medium, flaky-test
---
`tests/gateChange.test.ts` > **notifies every passenger on the flight** fails intermittently (roughly 1 run in 5 locally, more on busy CI runners):

```
AssertionError: expected [ ...(4) ] to have a length of 5 but got 4
```

Someone added `{ retry: 2 }` to keep CI green, which hides the problem instead of fixing it.

**Request**
- Find the root cause (the test is the suspect, not the gate-change logic).
- Make the test deterministic and remove the retry.
- Run it 50x in a loop to prove it's stable.

> Hint from `AGENTS.md`: in tests, wait for notifications with `await queue.drain()`, not fixed sleeps.

> **Workshop bonus exercise** (any module with spare time).
