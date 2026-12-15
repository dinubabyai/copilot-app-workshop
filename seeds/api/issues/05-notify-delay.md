---
title: Notify passengers when a flight is delayed more than 30 minutes
labels: api, priority: high, passenger-experience
---
Today a delay only raises an internal ops alert (`FlightService.updateStatus`). Passengers find out at the gate.

**Request**
When a flight's delay goes **above 30 minutes**, notify every passenger on the flight through their preferred channels.

- Message includes flight number, destination and new estimated departure time.
- Don't spam: only notify again if the delay grows by another 30+ minutes.
- Never include passenger names or PNRs in logs.

**Acceptance criteria**
- [ ] Notifications recorded with kind `DELAY`
- [ ] Tests for: 30 min (no notify), 31 min (notify), 40 -> 50 (no re-notify), 40 -> 75 (re-notify)

> **Workshop stretch goal:** try this one with **Copilot Fusion Max** and compare the plan with Fusion Standard (module 3).
