# Troubleshooting

Find your symptom, apply the fix. If nothing here helps, ask your facilitator and include the **exact message** you see.

## Accounts, policies and features

| Symptom | Cause | Fix |
|---|---|---|
| The Copilot app says it is disabled by your organization | The **GitHub Copilot app** policy is off | Admin: [checklist](admins.md). Meanwhile use a personal Copilot plan. |
| **Copilot Fusion** missing in the model picker | Plan, policy or region | Use any model; in module 3 compare two different models. Fusion **Max** may be hidden when some models are disabled by policy. |
| **Cloud** missing in **Environment** | Cloud agent disabled for the repo or org | Admin enables the **Copilot cloud agent** and adds your practice repos. |
| **Copilot** missing in the **Assignees** list | Same | Same |
| **Copilot** missing in **Reviewers** | Copilot code review disabled | Admin enables **Copilot code review**. |
| **Cloud** not offered for automations | Needs cloud agent + a **private/internal** repo + the **Enable automations** policy | Admin; keep the repos private. |
| **Projects** or **Canvas** menus missing | Preview feature, old app version or policy | Update the app; ask your admin about preview features / extensions. |
| Sign-in loops | Browser session | Sign out of GitHub in the browser, sign in again, retry. |
| GHE.com (data residency) sign-in fails | Wrong host | Choose **GitHub Enterprise Cloud** and enter `YOUR-SUBDOMAIN.ghe.com`; pass `--host YOUR-SUBDOMAIN.ghe.com` to every workshop command. |

## The setup command (`scripts/workshop.mjs`)

| Symptom | Fix |
|---|---|
| `Token has the "workflow" scope` fails | `gh auth refresh --scopes repo,workflow` |
| `…is free` fails | Use another prefix: `node scripts/workshop.mjs bootstrap --prefix mine-` and put `mine-` in the site's **Repo name prefix**. |
| Could not create the ruleset | See *Add the ruleset by hand* below. |
| Stopped half-way | `node scripts/workshop.mjs teardown`, fix the problem, run `bootstrap` again. |
| `Expected "…" to become issue #N but GitHub numbered it #M` | The repo was not empty or something created an issue meanwhile. `teardown` and run again. |
| Windows: `git apply` fails with whitespace errors | Run `git config --global core.autocrlf false` and retry from a fresh `teardown` + `bootstrap`. |
| Corporate proxy blocks `git push` | Configure git's proxy (`git config --global http.proxy …`) and retry. |

### Add the ruleset by hand

1. Repository **Settings → Rules → Rulesets → New ruleset → New branch ruleset**.
2. Name: `Workshop: main needs a pull request and green CI`. **Enforcement status: Active**.
3. **Target branches → Add target → Include default branch**.
4. Tick **Require a pull request before merging** (required approvals: **0**).
5. Tick **Require status checks to pass** → **Add checks** → `build-and-test`.
6. **Create**. No rulesets on private repos for your plan? Use **Settings → Branches → Add branch protection rule** for `main` with the same two requirements.

## CI and tests

| Symptom | Fix |
|---|---|
| CI does not start | Repo **Actions** tab → enable workflows. Pull requests from a bot/agent show **Approve and run workflows**. |
| `npm ci` fails | Node must be v20+. Delete `node_modules` and retry. |
| Port 3000 or 5173 already in use | Stop the other program, or run on another port (`PORT=3100 npm run dev`; the web app's port is fixed at 5173, so close what uses it). |
| Playwright cannot find a browser | `npx playwright install chromium` (needed only for `npm run test:e2e`). |
| `curl` behaves strangely in PowerShell | In **Windows PowerShell** write `curl.exe` (plain `curl` is a different command). |

## Copilot behaviour

| Symptom | Fix |
|---|---|
| It starts coding in **Plan** mode | `Stop. Do not change files. Only write the plan.` |
| It "fixes" CI by editing the tests | `Revert changes to the tests. Fix the code, not the tests.` |
| It copies a constant instead of reusing it | Name the constant and the function it must call. |
| The answer ignores `AGENTS.md` | `Re-read AGENTS.md and list which rules your change must follow, then redo it.` |
| A cloud task stalls | Open its log (<https://github.com/copilot/agents>); comment `@copilot please continue and tell me what blocks you.` |
| Cloud agent cannot download a browser/package | The cloud sandbox has a network firewall; ask your admin to allow the host, or ask Copilot to cover the change without that download. |
| Agent Merge is not available | Not for stacked or fork pull requests; update the app. |

## Still stuck?

Open an issue in the workshop repository with: the module and step number, the exact message, your operating system, and
the output of `node scripts/workshop.mjs preflight`.
