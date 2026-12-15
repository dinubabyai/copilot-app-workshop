---
title: Show arrival time in destination local time on the flight detail page
labels: web, passenger-experience
---
The detail page only shows IST. Passengers flying DEL-JFK want the arrival time in New York time too.

**Request**
- Show estimated arrival as `06:10 EST (16:40 IST)`.
- Add the IANA time zone to the airport lookup (`src/api/airports.ts`).
- Unit tests for at least JFK, LHR and SYD (DST edge cases).
