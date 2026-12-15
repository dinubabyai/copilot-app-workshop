---
title: "Migration: split passenger name into first and last name"
labels: api, data, priority: medium
---
`Passenger.name` is a single string ("Priya Nair"). Check-in, APIS (advance passenger information) and loyalty all need **first** and **last** name separately, and the `boardingPassName` heuristic breaks for multi-part surnames.

**Request**
- Replace `name` with `firstName` and `lastName`.
- Add a migration in `src/store/migrations/`.
- Update the API and the OpenAPI contract.
