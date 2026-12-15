# Cheat sheet

## Workshop commands

| Do this | Command |
|---|---|
| Check your machine and account | `node scripts/workshop.mjs preflight` |
| Create the practice repos | `node scripts/workshop.mjs bootstrap` |
| Use an organization | add `--owner YOUR-ORG` |
| Avoid a name clash | add `--prefix mine-` |
| GHE.com host | add `--host YOUR-SUBDOMAIN.ghe.com` |
| See what exists | `node scripts/workshop.mjs status` |
| Print one-click links | `node scripts/workshop.mjs links` |
| Delete everything | `node scripts/workshop.mjs teardown` |

## What is where

| Repo | Item | Number | Module |
|---|---|---|---|
| API | BRD FOPS-API-001 gate options | issue **#1** | 3 |
| API | BRD FOPS-API-002 shift handover | issue **#2** | 4 |
| API | Bug: on-time stats | issue **#3** | 4 |
| API | BRD FOPS-API-003 delay reason | issue **#4** | 9 |
| API | Boarding-pass resend (red CI) | pull request **#10** | 5, 6, 7 |
| API | `GET /api/version` | pull request **#11** | 7 |
| Web | BRD FOPS-WEB-004 delay reason on cards | issue **#1** | 9 |
| Web | Bug: badge overlaps gate on mobile | issue **#2** | 4 |

## Local development

| API (`workshop-flight-ops-api`) | Web (`workshop-flight-ops-web`) |
|---|---|
| `npm ci` | `npm ci` |
| `npm run dev` — port **3000** | `npm run dev` — port **5173** (proxies `/api` to 3000) |
| `npm test` | `npm test` |
| `npm run lint && npm run typecheck && npm run build` | same, plus `npm run test:e2e` (Playwright) |

API key for local calls: header `x-api-key: dev-ops-key`. Write endpoints, manifests and passenger search need it.

```text
curl -s -H "x-api-key: dev-ops-key" http://localhost:3000/api/flights/AI-503/gate-options
curl -s http://localhost:3000/api/flights?status=DELAYED
curl -s http://localhost:3000/api/stats/on-time
```

Windows PowerShell: use `curl.exe`.

## Copilot app

| Setting when starting a session | Choices |
|---|---|
| **Environment** | **This computer** / **Cloud** |
| **Workspace** | **New worktree** (safe, isolated) / **Current checkout** |
| **Mode** | **Interactive** (asks often) / **Plan** (plan first, no edits) / **Autopilot** (works alone) |
| **Model** | …**Copilot Fusion** (Standard / High / Max) |
| **Tool permissions** | Ask every time / Assisted / Approve all |

| Slash command | Use |
|---|---|
| `/create-canvas …` | Build a canvas |
| `/orchestrate` | Let a project coordinator split work into child sessions |
| `/sandbox on` / `/sandbox off` | Turn the local sandbox on or off |

| Pull request feature | When |
|---|---|
| **Fix failing checks** | CI is red |
| **Fix** on a comment | A review comment must be addressed |
| **Agent Merge** (toggle) | Keep fixing CI, comments and conflicts, then merge |
| **Enable auto-merge** (GitHub) | A required check is still running; merge when it passes |
| **Watch and fix** (cloud, in merge box) | Fix failed workflows and conflicts (does not merge) |
| `@copilot …` in a comment | Steer a cloud agent working on that pull request |

## One-click links (deep links)

| Opens | Form |
|---|---|
| A repo | `ghapp://github.com/OWNER/REPO` |
| A pull request | `ghapp://github.com/OWNER/REPO/pull/10` |
| New session | `ghapp://session/new?repo=OWNER%2FREPO&mode=plan&prompt=…` |
| New project | `ghapp://project/new?name=…&repo=OWNER%2FREPO&repo=OWNER%2FREPO2` |
| New automation | `ghapp://automations/new?name=…&trigger=manual&prompt=…` |

Wrap any of them as `https://github.com/copilot/app/launch?open=<URL-encoded link>` to make it work from a browser or a README.

## Documentation

- [GitHub Copilot app](https://docs.github.com/en/copilot/concepts/copilot-surfaces/github-copilot-app)
- [Agent sessions](https://docs.github.com/en/copilot/how-tos/github-copilot-app/agent-sessions)
- [Copilot Fusion](https://docs.github.com/en/copilot/concepts/models/copilot-fusion)
- [Automations](https://docs.github.com/en/copilot/how-tos/github-copilot-app/using-automations)
- [Projects](https://docs.github.com/en/copilot/how-tos/github-copilot-app/working-with-projects)
- [Issues and pull requests in the app](https://docs.github.com/en/copilot/how-tos/github-copilot-app/managing-issues-and-pull-requests)
- [Canvas extensions](https://docs.github.com/en/copilot/how-tos/github-copilot-app/working-with-canvas-extensions)
- [Deep links](https://docs.github.com/en/copilot/how-tos/github-copilot-app/open-with-deep-links)
- [Watch and fix pull requests](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/watch-and-fix-pull-requests)
- [Copilot code review](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/use-code-review)
