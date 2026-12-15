---
title: "feat: add GET /api/version"
branch: feature/version-endpoint
labels: api
commit: "feat: add GET /api/version"
---
## What

Adds a tiny public `GET /api/version` endpoint that returns the service name and database schema version.
Includes a test, an OpenAPI entry and a README row.

## Why

Ops dashboards need to know which schema version an instance is running before they deploy.

## Notes

CI should be green. This pull request is used in the workshop to practise **auto-merge**, and it will
develop a **merge conflict** once the boarding-pass pull request lands — that is on purpose.
