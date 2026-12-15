# Facilitator guide

For the person running the workshop for a group. Learners never need this page: everything they do is in modules 0 – 11.

> [!WARNING]
> The folder `solutions/` in the repository is the **answer key** (reference patches). Do not share it with learners before
> they finish.

## Formats

| Format | Modules | Length |
|---|---|---|
| **Full day** | 0 – 11 | about 5 h of exercises + breaks |
| **Half day** | 0, 1, 2, 3, 5, 6, 7 | about 2.5 h |
| **Cloud and automation focus** | 0, 1, 2, 4, 8, 9 | about 3 h |
| **Self-paced** | any | Learners work alone from the Pages site |

### Time-saving order (full day)

Cloud tasks take 5–15 minutes. After module 2 let everyone do **module 4, parts A and B** (start the three cloud tasks), then module 3,
then return to **module 4, part D** to review the results. Nobody waits.

## Before the day

1. **One week before:** send the [admin checklist](admins.md) to the organization's Copilot admin and have them do the 10-minute pre-flight at the bottom.
2. **Three days before:** send learners this message:

    > Please complete **module 0 (Prerequisites)** and **module 1 (Install the Copilot app)** from the workshop site before the session:
    > <https://sidlabs-platform.github.io/copilot-app-workshop/>. You need a Copilot Pro/Pro+/Business/Enterprise licence, Node 20+, git and the GitHub CLI.
    > If you use Copilot from work, ask your admin to read the "Enterprise admin checklist" page.

3. **One day before:** run `node scripts/workshop.mjs bootstrap --yes` yourself in the organization, click through modules 5–7 once, then `teardown`.
4. Check the **AI credit / premium request budget**: cloud sessions, Fusion High/Max and Max reviews are the big spenders.

## What is seeded, and what "good" looks like

### API pull request #10: *boarding-pass resend* (modules 5, 6, 7)

Two tests fail (`202` expected; `BOARDING` expected). Five planted problems:

| Problem | Where | Good fix |
|---|---|---|
| Passenger name and PNR written into a log **message** (the logger only redacts structured fields) | `operations.ts` log line | Log a constant event name plus `{ flightNumber }` |
| `:pnr` not validated | `req.params.pnr as string` | `parseParams(pnrParam, req)` |
| Wrong notification kind | `kind: 'GATE_CHANGE'` | `kind: 'BOARDING'` |
| `200` instead of `202` | `res.json(…)` | `res.status(202).json(…)` |
| No OpenAPI / README entry | docs | Add both |

Reference fix: `solutions/api-pr10-boarding-pass-fix.patch` (applies on top of the seeded branch).

### API pull request #11: *version endpoint* (module 7)

Clean and green. It conflicts with #10 **by design** in `src/routes/operations.ts` (both append a route before `return router`), and usually in `docs/openapi.yaml`
(both append a path at the end).

### Issues and their reference solutions

| Issue | Reference patch (apply to a clean API/web clone with `git apply`) | Expected result |
|---|---|---|
| API #1 gate options | `solutions/api-001-gate-options.patch` | AI-503: 6 free gates (12 current, 10, 11, 15, 16, 18); 14 and 17 busy (AI-143, AI-439, 10 min). AI-915's current gate 14 is busy (AI-2415, 40 min) |
| API #2 shift handover | `solutions/api-002-shift-handover.patch` | Seed: total 20, departed 3, delayed 4, cancelled 1, worst AI-915 / 75; attention AI-475 *Cancelled*, AI-915 *Delayed 75 min* |
| API #3 on-time bug | `solutions/api-003-on-time-stats.patch` | total 20, onTime 14, delayed 5, cancelled 1, 73.7 %, average 10 |
| API #4 delay reason | `solutions/api-004-delay-reason.patch` | AI-503 WEATHER, AI-2803 LATE_INBOUND, AI-915 ATC, AI-127 TECHNICAL; migration `004_delay_reason` |
| Web #1 delay reason | `solutions/web-001-delay-reason.patch` | AI-503 card shows *Reason: Weather* |
| Web #2 mobile overlap | `solutions/web-002-mobile-overlap.patch` | Badge and gate do not intersect at 320, 375, 390 and 480 px |

Web #1 and web #2 are independent: web #1 only requires that the *reason* line does not collide with the badge or gate. When running the web e2e tests locally, **stop any API on port 3000**; they rely on the offline demo data.

`solutions/NOTES-*.md` hold the captured outputs and the list of ambiguities found while building the references (already folded into the issues).
The "Gate board" canvas in `solutions/canvas/gate-board/` is a more advanced canvas (it performs actions) to show after module 10.

## Where learners usually get stuck

| Where | Why | What to say |
|---|---|---|
| Module 2 | The token lacks the `workflow` scope | `gh auth refresh --scopes repo,workflow` |
| Module 2 | Name already used | `--prefix mine-` and the site's prefix field |
| Modules 3, 4 | **Cloud** / **Copilot** assignee missing | Policy; admin checklist item 5 |
| Module 4 | Web agent cannot download Playwright browsers | Firewall; accept unit-test coverage |
| Module 6 | The agent edits the tests | The `fixPullRequest` prompt |
| Module 7 | **Enable auto-merge** not visible | The check is already green; re-run jobs |
| Module 7 | Pull request #11 has no conflict | #10 is not merged yet |
| Module 9 | Web finished before the API contract existed | Point at the Library file |
| Module 10 | Canvas shows nothing | API not running on port 3000 |

## Debrief questions (10 minutes at the end)

1. Which tasks would you hand to a **cloud** agent at work, and which would you keep **local**?
2. Where did **Plan mode** save you from a wrong implementation?
3. What did Copilot's **review** miss that a human would catch? What did it catch that you missed?
4. Which **rule** (ruleset, required check, `AGENTS.md`) made automation safe enough to trust?
5. What one **automation** would you create for your own team on Monday?

## Maintaining the workshop

- **Prompts** live in `docs/assets/workshop.config.json` and must appear verbatim in the docs. `npm run check` enforces it.
- **Changing a seeded issue or pull request:** edit `seeds/…`, then re-run `npm test` (it builds both repos against a fake GitHub) and `npm run check`.
- **Refreshing the sample code:** `node scripts/sync-snapshots.mjs --api <clone> --web <clone>`. The seeded patches and solutions were built against the pinned commits in
  `sample-app/sources.json`; if they stop applying, regenerate them.
- **Numbers:** the guide refers to fixed numbers (API issues #1 – #9, pull requests #10 – #11, web issues #1 – #7). The CLI aborts if GitHub numbers anything differently.
