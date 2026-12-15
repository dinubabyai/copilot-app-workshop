---
title: "feat: let passengers re-send their boarding pass"
branch: feature/boarding-pass-resend
labels: api, passenger-experience
commit: "feat: resend boarding pass by PNR"
---
## What

Adds `POST /api/bookings/:pnr/boarding-pass/resend`. Looks the booking up by PNR and queues a notification
on each of the passenger's preferred channels so the self-service app can offer a "send it again" button.

## Why

Customer support gets ~200 calls a day from passengers who deleted their boarding pass email.

## Status

> ⚠️ **Work in progress — written in a hurry.** CI is red and nobody has reviewed it yet.
> This is the pull request you will review and fix in the Copilot app during the workshop.

- [x] Endpoint implemented
- [x] Tests written
- [ ] Tests passing
- [ ] Documented
