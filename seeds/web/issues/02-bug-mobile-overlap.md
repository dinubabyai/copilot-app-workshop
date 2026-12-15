---
title: "Bug: delay badge overlaps the gate number on mobile"
labels: web, bug, mobile, priority: high, passenger-experience
---
## 🐞 Bug report

| | |
|---|---|
| **Reporter** | Passenger (iPhone, 390 px wide) |
| **Used in workshop module** | 4 — Cloud agent (assign to Copilot from GitHub) |

On delayed flights the red **+40 min** badge sits on top of the gate number, so passengers can't see which gate to go to.

### Steps to reproduce

1. `npm run dev` and open http://localhost:5173 in a browser window 480 px wide or narrower (or use device emulation at 390 px).
2. Look at the delayed cards (AI-503, AI-915, AI-2803, AI-127). Every delayed card is affected; AI-503 is just the example.

### Expected

The delay badge and the gate number are **both fully visible**.

### Analysis hint

In `src/components/FlightCard.module.css` the badge is `position: absolute` in the top-right corner, and at `max-width: 480px`
the card layout moves the gate block into the **same** top-right corner.

### Acceptance criteria

- [ ] No overlap at 320, 375, 390 and 480 px widths (and nothing regresses on desktop).
- [ ] A Playwright test in `tests/e2e/` at 320, 375, 390 and 480 px viewports asserts that the bounding boxes of the delay badge (`data-testid="delay-badge"`) and the gate number (`data-testid="gate-number"`) on the AI-503 card **do not intersect**.
- [ ] The Playwright test **fails** before your fix and **passes** after (say so in the PR description).
- [ ] `npm run lint && npm run typecheck && npm test && npm run build` pass.
