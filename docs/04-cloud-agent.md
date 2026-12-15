# 4. Cloud agent

<span class="time">40 min</span> &nbsp; **You need:** module 3 done. Your organization must allow the **Copilot cloud agent** for your repos
(see [Prerequisites](00-prerequisites.md)).

## Goal

Hand **three tasks** to Copilot running **on GitHub** (not on your computer) and review what comes back:

| Task | Where you start it | Issue |
|---|---|---|
| Implement the **shift handover report** | In the Copilot app, **Environment: Cloud** | API **#2** (BRD FOPS-API-002) |
| Fix the **on-time stats bug** | On github.com: assign the issue to Copilot | API **#3** |
| Fix the **mobile overlap bug** | On github.com: assign the issue to Copilot | Web **#2** |

> [!NOTE]
> **Cloud vs local.** A cloud session runs in a GitHub-hosted sandbox: it keeps working when you close your laptop and
> opens a pull request at the end. A local session runs on your computer with your files, tools and permissions.
> Use cloud for well-specified tasks you can review later; use local for exploratory work.

## Steps

### Part A: start the BRD in a cloud session (5 min)

1. 🧭 Read [API issue #2](#){ data-launch="github" data-repo="api" data-path="issues/2" } (the BRD). Note the five section headings of the
   text note: `FLIGHTS`, `GATE CHANGES`, `OPS ALERTS`, `NOTIFICATIONS`, `ATTENTION`.
2. 🧭 Start the session:

    [Start the cloud session](#){ data-launch="session" data-repo="api" data-mode="autopilot" data-prompt="cloudHandover" .md-button .md-button--primary }

    **Or by hand:** click **New**, choose Repository `workshop-flight-ops-api`, and paste:

    ```text
    Implement issue #2 (BRD FOPS-API-002: shift handover report). Follow AGENTS.md and .github/copilot-instructions.md exactly: zod validation, logic in a service, tests that use queue.drain() instead of sleeps, no passenger data in responses or logs, and docs/openapi.yaml plus the README endpoint table updated. Make npm run lint, npm run typecheck, npm test and npm run build pass, then open a pull request whose description says 'Closes #2'.
    ```

3. 🧭 **Before you send**, set **Environment** to **Cloud** (the deep link cannot set this for you) and **Mode** to **Autopilot**.
4. 🧭 Press **Send**.
5. 👀 **You should see** the session start in the **Cloud**; its status shows it is working. You can close the session view —
   it keeps running.

### Part B: assign the two bugs on github.com (5 min)

6. 🧭 [Open API issue #3](#){ data-launch="github" data-repo="api" data-path="issues/3" } in your browser.
7. 🧭 In the right sidebar click **Assignees** and choose **Copilot**.
8. 🧭 If a dialog asks for **additional instructions**, paste:

    ```text
    Follow the business rules in the issue exactly. Update the OpenAPI description. If you change an existing test, add a comment saying why. Run npm run lint, npm run typecheck, npm test and npm run build before you open the pull request.
    ```

    and confirm (**Assign**).
9. 👀 **You should see** a 👀 reaction on the issue within a few seconds, and later a draft pull request linked to it.
10. 🧭 Repeat for [web issue #2](#){ data-launch="github" data-repo="web" data-path="issues/2" }
    (the mobile overlap bug) with the same instructions.

    > [!TIP]
    > You can also start cloud tasks from the **Agents** tab on GitHub (<https://github.com/copilot/agents>). That page lists
    > every cloud task you have, whichever way it was started.

### Part C: watch the work (5 min)

11. 🧭 In the app click **Sessions**. 👀 **You should see** your cloud session. Open it to read what the agent is doing.
12. 🧭 For the two issues you assigned on github.com, open <https://github.com/copilot/agents> and click each task to
    read its log. 👀 **You should see** it reading `AGENTS.md`, running `npm ci`, then tests.

### Part D: review and verify each pull request (20 min)

Each task ends with a **pull request** (typically in 5–15 minutes). For **each** of the three:

13. 🧭 Open the pull request. If CI shows **Workflows awaiting approval**, click **Approve and run workflows** (GitHub
    waits for a human before running workflows on agent-created branches).
14. 👀 **You should see** the `build-and-test` check turn **green** after 1–3 minutes.
15. 🧭 Read the description. 👀 It must link its issue with `Closes #…`: `Closes #2` (API handover report), `Closes #3` (API on-time bug) and `Closes #2` (web mobile bug — a different repository).

**Verify the shift handover report (API #2):**

16. 🧭 Check out its branch and start the server:

    ```text
    cd workshop-flight-ops-api
    gh pr list --search "shift handover" --state open
    gh pr checkout PR-NUMBER-FROM-THE-LIST
    npm ci
    npm test
    npm run dev
    ```

17. 🧭 In a **second terminal** (Windows PowerShell: `curl.exe`):

    ```text
    curl -s -H "x-api-key: dev-ops-key" "http://localhost:3000/api/reports/shift-handover?format=text"
    ```

18. 👀 **You should see** a plain-text note with five headings. `FLIGHTS` reports **20 total, 3 departed, 4 delayed, 1 cancelled**
    and the worst delay **AI-915, 75 minutes**; `ATTENTION` lists **AI-475** (Cancelled) and **AI-915** (Delayed 75 min).
19. 🧭 Check the rules:

    ```text
    curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/reports/shift-handover"
    curl -s -o /dev/null -w "%{http_code}\n" -H "x-api-key: dev-ops-key" "http://localhost:3000/api/reports/shift-handover?format=xml"
    curl -s -o /dev/null -w "%{http_code}\n" -H "x-api-key: dev-ops-key" "http://localhost:3000/api/reports/shift-handover?from=2026-12-16T10:00:00.000Z&to=2026-12-16T09:00:00.000Z"
    ```

    👀 **You should see** `401`, `400`, `400`.
20. 🧭 **No passenger data:** search the response and the code:

    ```text
    git grep -n -i "pnr\|passenger.name\|\.name" -- src/services/reportService.ts src/routes/reports.ts
    ```

    👀 **You should see** no passenger name or PNR being read. (File names may differ slightly; search the files Copilot added.)
    Stop the server with **Ctrl+C**.

**Verify the on-time stats bug (API #3):**

21. 🧭 On the bug's pull request branch (`gh pr checkout …`), run `npm run dev`, then:

    ```text
    curl -s http://localhost:3000/api/stats/on-time
    ```

    👀 **You should see** `"total":20`, `"onTime":14`, `"delayed":5`, `"cancelled":1`, `"onTimePercentage":73.7`.

**Verify the mobile bug (web #2):**

22. 🧭 In the web pull request, open **Files changed** and find the new Playwright test. 👀 It must compare the
    **bounding boxes** of the delay badge and the gate number at a phone-sized viewport.
23. 🧭 The PR description must say the test **failed before** and **passed after** the fix. Look at the `build-and-test` check:
    **green** means the Playwright test passes in CI.

### Part E: steer an agent (5 min)

24. 🧭 On the **shift handover** pull request, add a comment:

    ```text
    @copilot Please confirm with a test that a window of exactly 24 hours is accepted and 24 hours plus one second returns 400. If it is already covered, reply with the test name.
    ```

25. 👀 **You should see** 👀 on your comment, then a reply or a new commit from Copilot.

## ✅ Checkpoint

- [ ] Three pull requests created by Copilot exist (API #2, API #3, web #2), each with `build-and-test` **green**.
- [ ] The shift handover note shows **20 / 3 / 4 / 1**, worst delay **AI-915 / 75**, and `401`, `400`, `400` for the three bad calls.
- [ ] `/api/stats/on-time` shows `onTime: 14`, `cancelled: 1`, `onTimePercentage: 73.7`.
- [ ] The web pull request contains a Playwright test comparing two bounding boxes.
- [ ] You steered one agent with an `@copilot` comment.

> [!WARNING]
> **Do not merge** these three pull requests. They would conflict with the ones you use in modules 5–7.

## If something goes wrong

| Problem | Fix |
|---|---|
| **Cloud** is not in the Environment list | Your org has not enabled the Copilot **cloud agent** for this repo. See the [admin checklist](admins.md). |
| **Copilot** is not in the Assignees list | Same cause. Ask an org owner to enable the cloud agent for your practice repos. |
| Nothing happens after assigning | Wait 1–2 minutes and reload; open <https://github.com/copilot/agents>. |
| CI never starts on the agent's PR | Click **Approve and run workflows** on the PR. |
| The web agent cannot install Playwright browsers | Reply on the PR: `@copilot Browser downloads are blocked here. Cover the fix with a Vitest + Testing Library test instead, and keep the Playwright test in the PR.` |
| The task takes more than 20 minutes | Open its log. If it is stuck, comment `@copilot please continue and summarise what is blocking you.` |
| Output differs from the numbers above | Read the BRD again; compare with the acceptance criteria and tell the agent exactly which criterion fails. |

## What you learned

- Cloud agents work **in parallel** and **unattended**; you come back to review pull requests.
- Quality depends on the **issue**: numbered requirements and acceptance criteria let you check the result in minutes.
- You steer a running agent by **commenting on its pull request** with `@copilot`.
