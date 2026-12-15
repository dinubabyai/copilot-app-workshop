# 7. Agent Merge and auto-merge

<span class="time">30 min</span> &nbsp; **You need:** module 6 done (pull request #10 is green and fully reviewed). Pull request **#11** is still open and untouched.

## Goal

Merge pull request **#10** with **auto-merge**, watch pull request **#11** develop a **merge conflict**, and let
**Agent Merge** resolve it and merge it.

## Three ways to get a pull request merged (read this first)

| Feature | Where | What it does | What it does **not** do |
|---|---|---|---|
| **Auto-merge** | GitHub (built in) | Merges **by itself** as soon as the required checks pass | Fix anything. If CI fails it just waits |
| **Agent Merge** | Copilot app (toggle at the top of the pull request) | **Fixes** failing CI, review comments and conflicts, then merges | Work on stacked or fork pull requests |
| **Watch and fix** | Cloud agent, in the pull request's merge box | Fixes failed workflows and conflicts | Merge for you |

> [!NOTE]
> The **Enable auto-merge** button only appears when the pull request **cannot be merged yet** (a required check is still
> running or failing). On a pull request that is already green you simply get **Merge**.

## Steps

### Part A: read the rule that protects `main` (3 min)

1. 🧭 [Open your API repo's rulesets](#){ data-launch="github" data-repo="api" data-path="settings/rules" } (**Settings → Rules → Rulesets**).
2. 👀 **You should see** a ruleset named **"Workshop: main needs a pull request and green CI"**. Open it: it requires a pull
   request and the status check **`build-and-test`** before anything reaches `main`.
   (No ruleset? `bootstrap` printed manual steps; see [Troubleshooting](troubleshooting.md).)

### Part B: merge #10 with auto-merge (8 min)

3. 🧭 Open pull request **#10** on github.com: [open pull request #10](#){ data-launch="github" data-repo="api" data-path="pull/10" }.
4. 🧭 To get a pending check: scroll to the **Checks** area, click **Re-run all jobs** (or open the **Actions** tab, open the latest
   run for this branch and click **Re-run all jobs**).
5. 👀 **You should see** the check turn yellow (running) and, in the merge box, a button **Enable auto-merge**.
6. 🧭 Click **Enable auto-merge**, choose **Squash and merge** and confirm.
7. 👀 **You should see** *"Auto-merge enabled"*. Go and get a coffee: within 1–3 minutes the check turns green and
   GitHub **merges the pull request for you** and deletes the branch.
8. 🧭 Confirm: pull request #10 shows a purple **Merged** badge.

### Part C: watch #11 turn into a conflict (2 min)

9. 🧭 Open pull request **#11** ([open it](#){ data-launch="github" data-repo="api" data-path="pull/11" }) and reload.
10. 👀 **You should see** *"This branch has conflicts that must be resolved"* with `src/routes/operations.ts` listed
    (and probably `docs/openapi.yaml`). Both pull requests added a route at the bottom of the same file — a classic conflict.

### Part D: let Agent Merge fix and merge #11 (12 min)

11. 🧭 Open pull request **#11** in the Copilot app:

    [Open pull request #11 in the app](#){ data-launch="pull" data-repo="api" data-number="11" .md-button .md-button--primary }

12. 🧭 At the top of the pull request, switch on **Agent Merge**.
13. 👀 **You should see** the pull request go through these stages, with a status you can watch:
    1. Copilot **merges `main` into the branch** and **resolves the conflict** (it must keep **both** routes).
    2. It **pushes** and CI starts.
    3. If CI fails it **fixes** it; if there are review comments it addresses them.
    4. When `build-and-test` is green it **merges** the pull request.
14. 🧭 While it works, open **Files changed** and read how it resolved `operations.ts`.
    👀 The file must contain **both** `router.post('/bookings/:pnr/boarding-pass/resend', …)` **and**
    `router.get('/version', …)`.

### Part E: verify `main` (5 min)

15. 🧭 In your terminal:

    ```text
    cd workshop-flight-ops-api
    git checkout main
    git pull
    npm ci
    npm test
    ```

16. 👀 **You should see** every test pass (the endpoints from both pull requests are tested).
17. 🧭 Start the server (`npm run dev`) and, in a second terminal (Windows PowerShell: `curl.exe`):

    ```text
    curl -s http://localhost:3000/api/version
    ```

18. 👀 **You should see** `{"data":{"service":"flight-ops-api","schemaVersion":3}}`. Stop the server with **Ctrl+C**.
19. 🧭 [Open the commit history](#){ data-launch="github" data-repo="api" data-path="commits/main" }.
    👀 **You should see** two new squash commits (from #10 and #11) on top of the first one.

## ✅ Checkpoint

- [ ] You saw **Enable auto-merge** appear and used it; pull request **#10** is **Merged**.
- [ ] Pull request **#11** showed a conflict, then Agent Merge resolved it and merged it.
- [ ] On `main`, `operations.ts` has both routes, `npm test` passes, and `/api/version` answers.
- [ ] You can explain the difference between **auto-merge**, **Agent Merge** and **Watch and fix** (table above).

## If something goes wrong

| Problem | Fix |
|---|---|
| **Enable auto-merge** never appears | The check is already green. Click **Re-run all jobs** and reload while it runs. If it still does not appear, auto-merge is disabled: **Settings → General → Pull Requests → Allow auto-merge**. |
| "Auto-merge" is greyed out in a **ruleset-less** repo | Auto-merge needs a **required** status check. Add the ruleset (see Troubleshooting). |
| There is no **Agent Merge** toggle | It does not work on stacked or fork pull requests, and needs a recent version of the app. Update the app. |
| Agent Merge stops with a conflict it cannot resolve | Tell it in the session: `Keep both routes. Keep my README row and the other one. Then continue.` |
| Pull request #11 shows **no conflict** | Pull request #10 has not merged yet. Finish Part B first. |
| `main` fails tests after the merges | Open a **New** session on `main` and send: `npm test fails on main after merging two pull requests. Find the cause and open a pull request that fixes it.` |

## What you learned

- **Auto-merge** is a patient merge button. **Agent Merge** is an engineer that keeps working until the pull request is mergeable.
- Rules on `main` (required check + pull request) make "green" mean something, so automation is **safe**.
