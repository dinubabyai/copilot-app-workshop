# Enterprise admin checklist

Send this page to the person who administers GitHub Copilot for your **organization or enterprise**. Every item maps to a module
that fails without it. Policy names and locations change; use the closest match in **Settings → Copilot** (organization) or
**Policies → Copilot** (enterprise).

## Required for everyone

| # | What to enable | Where | Needed by module |
|---|---|---|---|
| 1 | A **Copilot Business or Enterprise licence** assigned to each attendee | Organization / enterprise → **Copilot → Access** | all |
| 2 | **GitHub Copilot app** policy: **Enabled** (this is separate from the Copilot CLI policy) | Enterprise/organization → **Policies → Copilot** | 1 – 11 |
| 3 | Attendees can **create private repositories** in the organization they will use | Organization → **Settings → Member privileges → Repository creation** | 2 |
| 4 | **GitHub Actions** enabled for the organization and allowed to run workflows from `actions/*` | Organization → **Settings → Actions** | 2 – 7 |

## Required for specific modules

| # | What to enable | Needed by module | Without it |
|---|---|---|---|
| 5 | **Copilot cloud agent** enabled, and the attendees' practice repositories included in its **repository access** | 4, 8 (cloud), 9 | No **Cloud** environment; no **Copilot** in **Assignees** |
| 6 | **Enable automations** policy (cloud automations; **private or internal** repositories only) | 8 | Only local automations work |
| 7 | **Copilot code review** enabled | 5, 6 | No **Copilot** in **Reviewers** |
| 8 | **Models**: the models Fusion uses must not be disabled (**Fusion Max** is hidden if some models are blocked) | 3 | **Fusion** limited or missing |
| 9 | **Preview features** / **extensions** allowed (Projects and canvases are previews) | 9, 10 | **Projects** or **Canvas** menus missing |
| 10 | **Rulesets** available for private repositories on your plan (they require a Team/Enterprise plan on private repos) | 7 | `bootstrap` prints manual branch-protection steps instead |

## Network and security

- Allow attendees to reach `github.com`, `api.github.com`, `gh.io`, `registry.npmjs.org` and the Copilot app's download hosts.
- The **cloud agent runs behind a firewall**. For the web bug in module 4 it may need to download a Playwright browser. Add the
  hosts your policy requires to the agent's allowlist, or accept that the agent will cover that task with unit tests only.
- Pull requests created by the cloud agent need a human to click **Approve and run workflows** (default protection).
- **No secrets** are used in the workshop. The only key (`dev-ops-key`) is a local demo value.
- The practice repositories are **private** and can be deleted by the attendee at the end ([module 11](11-cleanup.md)).

## Data residency and other hosts

- **GitHub Enterprise Cloud with data residency (`*.ghe.com`):** attendees choose **GitHub Enterprise Cloud** when signing in to the
  app and pass `--host YOUR-SUBDOMAIN.ghe.com` to the workshop commands.
- **GitHub Enterprise Server:** attendees sign in to the app with their **github.com** account first. Cloud features need a
  cloud-hosted organization.

## Cost control

- Cloud sessions, Fusion **High/Max**, code review **Max** and automations consume **AI credits** or premium requests.
- Automations have a **per-run AI credit limit** (minimum 30). The workshop uses the minimum. Attendees pause or delete
  their automations in module 11.
- Set an organization **budget** for premium usage before a large cohort.

## Quick pre-flight for the admin (10 minutes)

1. Create a test user in the target organization with a Copilot licence.
2. Have them run `node scripts/workshop.mjs preflight --owner YOUR-ORG`, then `bootstrap`.
3. In the new API repo: assign issue #3 to **Copilot**; request a **Copilot review** on pull request #10; open **Automations** in the app
   and see that **Cloud** is offered.
4. Run `node scripts/workshop.mjs teardown`.

If all four work, your attendees will not be blocked by policy.
