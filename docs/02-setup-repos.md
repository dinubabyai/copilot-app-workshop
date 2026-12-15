# 2. Create your practice repos

<span class="time">15 min</span> &nbsp; **You need:** modules 0 and 1 done; a terminal open in the `copilot-app-workshop` folder.

## Goal

Run **one command** that creates two **new private repositories in your account**, then open them in the Copilot app.

## What the command creates

| In each repo | API repo | Web repo |
|---|---|---|
| Starting code and CI workflow `build-and-test` | ✅ | ✅ |
| Issues (BRDs, bugs, backlog) | **9** (#1 – #9) | **7** (#1 – #7) |
| Pull requests | **2** (#10 and #11) | none |
| Rule: pull request + green CI before merging to `main` | ✅ | ✅ |
| Auto-merge enabled, branches deleted after merge | ✅ | ✅ |

The issues you will work on:

| Repo | # | Issue | Module |
|---|---|---|---|
| API | 1 | **BRD FOPS-API-001**: Conflict-aware gate options for a flight | 3 |
| API | 2 | **BRD FOPS-API-002**: Shift handover report for the duty manager | 4 |
| API | 3 | Bug: On-time stats count cancelled flights as on time | 4 |
| API | 4 | **BRD FOPS-API-003**: Delay reason on the flight status endpoint | 9 |
| API | 10 | Pull request: let passengers re-send their boarding pass (CI is **red**) | 5, 6, 7 |
| API | 11 | Pull request: add `GET /api/version` | 7 |
| Web | 1 | **BRD FOPS-WEB-004**: Show the delay reason on flight cards | 9 |
| Web | 2 | Bug: delay badge overlaps the gate number on mobile | 4 |

The other issues are a realistic backlog; use them if you finish early.

## Steps

### Part A: create the repositories

1. 🧭 In your terminal, make sure you are in the workshop folder:

    ```text
    cd copilot-app-workshop
    ```

2. 🧭 Run the checks. This changes nothing:

    ```text
    node scripts/workshop.mjs preflight
    ```

    Using an organization (because your licence is from work)? Add its name:

    ```text
    node scripts/workshop.mjs preflight --owner YOUR-ORG
    ```

3. 👀 **You should see** a list of ✓ marks ending with `All checks passed.`
   If you see ✗, read the `fix:` line under it, apply it, and run the command again.

4. 🧭 Create the repositories (add `--owner YOUR-ORG` if you used it in step 2):

    ```text
    node scripts/workshop.mjs bootstrap
    ```

5. 🧭 The command lists what it will create. Type `y` and press Enter.
6. 👀 **You should see**, after one or two minutes, many `✓` lines, then:

    ```text
    ✅ Done. Your practice repositories are ready:
       https://github.com/YOUR-USERNAME/workshop-flight-ops-api
       https://github.com/YOUR-USERNAME/workshop-flight-ops-web
    ```

    > [!NOTE]
    > It also writes `.workshop/launchpad.md` with one-click links to the Copilot app. Print them any time with
    > `node scripts/workshop.mjs links`.

### Part B: check the result on GitHub

7. 🧭 [Open the API repo's issues](#){ data-launch="github" data-repo="api" data-path="issues" }.
   👀 **You should see** 9 open issues, newest first, labelled `api`, `brd`, `bug`, …
8. 🧭 [Open the API repo's pull requests](#){ data-launch="github" data-repo="api" data-path="pulls" }.
   👀 **You should see** 2 open pull requests: `feat: let passengers re-send their boarding pass` (#10) and
   `feat: add GET /api/version` (#11).
9. 🧭 Wait 2–3 minutes, then refresh. Each pull request shows a CI check.
   👀 **You should see** #10 with a red ✗ (failing tests, **on purpose**) and #11 with a green ✓.

### Part C: install dependencies and run the tests locally

10. 🧭 Choose a folder for your repos (for example `~/workshop`) and clone the API repo:

    ```text
    gh repo clone YOUR-USERNAME/workshop-flight-ops-api
    cd workshop-flight-ops-api
    npm ci
    npm test
    ```

11. 👀 **You should see** `Tests  57 passed (57)`.
12. 🧭 Do the same for the web repo (go back up one folder first):

    ```text
    cd ..
    gh repo clone YOUR-USERNAME/workshop-flight-ops-web
    cd workshop-flight-ops-web
    npm ci
    npm test
    ```

13. 👀 **You should see** `Tests  49 passed (49)`.

### Part D: open the repos in the Copilot app

14. 🧭 Click the button below. Your browser asks to open the Copilot app; allow it.

    [Open the API repo in the app](#){ data-launch="repo" data-repo="api" .md-button .md-button--primary }
    [Open the web repo in the app](#){ data-launch="repo" data-repo="web" .md-button }

    > [!NOTE]
    > The buttons are disabled until you enter your GitHub username in **Your workshop settings** under the page title.

15. 🧭 **If the button does nothing:** in the app click **New**, open the **Repository** picker, choose
    **Add repository**, and add the folder `workshop-flight-ops-api` that you cloned in step 10. Repeat for the web repo.
16. 👀 **You should see** both repositories listed when you click the **Repository** picker on **New**.

## ✅ Checkpoint

- [ ] `preflight` ended with `All checks passed.` and `bootstrap` ended with `✅ Done.`
- [ ] The API repo has **9 issues** and **2 pull requests** (#10 red, #11 green after CI finishes).
- [ ] The web repo has **7 issues**.
- [ ] `npm test` passes locally: **57** tests in the API repo and **49** in the web repo.
- [ ] Both repositories appear in the Copilot app's **Repository** picker.

## If something goes wrong

| Problem | Fix |
|---|---|
| `preflight`: `…is free` fails | A repo with that name exists. Choose another prefix: `node scripts/workshop.mjs bootstrap --prefix mine-` (the site's settings box has a *Repo name prefix* field for this). |
| `preflight`: token lacks `workflow` | `gh auth refresh --scopes repo,workflow` |
| `bootstrap` says it could not create the ruleset | Your plan may not support rulesets on private repos. Follow the manual steps it prints (about 1 minute). Module 7 explains what the rule does. |
| `bootstrap` stops half-way | Run `node scripts/workshop.mjs teardown`, fix the message it printed, then run `bootstrap` again. |
| `already exists … .workshop/state.json` | You ran `bootstrap` before. Run `teardown` first. |
| Org blocks repo creation | Ask an org owner to allow you to create private repositories, or use your personal account. |
| CI does not start | Open the repo's **Actions** tab and click **I understand my workflows, go ahead and enable them**. |
| `npm ci` fails | Make sure `node --version` is v20 or higher. |

## What you learned

You now have a realistic, isolated sandbox. Each seeded issue is a **BRD with acceptance criteria**, and the repos carry
**rules** (`AGENTS.md`, `.github/copilot-instructions.md`, a `build-and-test` CI check) that Copilot must respect.
