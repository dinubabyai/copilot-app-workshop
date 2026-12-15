# 8. Automations (local and cloud)

<span class="time">30 min</span> &nbsp; **You need:** module 2 done. For the cloud automation: the Copilot **cloud agent** and the **automations** policy
enabled for your account (see the [admin checklist](admins.md)), and a **private or internal** repository (yours is private).

## Goal

Create two automations:

| | Runs | Trigger | Does |
|---|---|---|---|
| **Local**: Morning ops digest | On **your computer** (the app must be open) | Manual (you click) | Summarises your open pull requests and priority issues |
| **Cloud**: Issue triage | On **GitHub** (your laptop can be closed) | **Issue created** | Posts a triage comment on every new issue |

> [!NOTE]
> **Personal vs Shared.** An automation is either **Personal** (only yours) or **Shared** (the team's). You cannot change this
> later. Use **Personal** for the workshop.

## Steps

### Part A: local automation, "Morning ops digest" (10 min)

1. 🧭 Click **Automations** in the sidebar, then **New automation**.
   Shortcut: [fill in the form for me](#){ data-launch="automation" data-automation="localDigest" .md-button .md-button--primary }
2. 🧭 Fill the form:

    | Field | Value |
    |---|---|
    | **Name** | `Morning ops digest` |
    | **Type** | **Personal** |
    | **Where it runs** | **This computer** (local) |
    | **Repository** | `workshop-flight-ops-api` |
    | **Trigger** | **Manual** (you can switch it to **Daily 08:30** later) |
    | **Prompt** | *(paste the text below)* |

    ```text
    Summarize this repository's open pull requests and open issues labelled 'priority: high'. For each pull request say whether CI is passing, whether it has unresolved review comments, and what is blocking it. Finish with the one thing I should do first today. Keep it under 15 lines.
    ```

3. 🧭 Click **Create and run** (this saves it **and** runs it right now so you can test).
4. 👀 **You should see** a new session open (named after the automation). Within a minute it prints a short digest: your open
   pull requests from modules 3 and 4, the `priority: high` issues, and one recommended next action.
5. 🧭 Open the automation's **run history**. 👀 You should see one run with a status of **succeeded**.

    > [!WARNING]
    > **Local** automations only run while the Copilot app is open and your computer is awake. That is why a **cloud** automation
    > exists.

### Part B: cloud automation, "Issue triage" (15 min)

6. 🧭 **Automations → New automation** again.
7. 🧭 Fill the form:

    | Field | Value |
    |---|---|
    | **Name** | `Issue triage` |
    | **Type** | **Personal** |
    | **Where it runs** | **Cloud** |
    | **Repository** | `workshop-flight-ops-api` |
    | **Trigger** | **Issue created** |
    | **Per-run AI credit limit** | `30` (the minimum; keeps cost small) |
    | **Prompt** | *(paste the text below)* |

    ```text
    A new issue was opened. Read it together with AGENTS.md. Post ONE comment that says: (1) whether it is a bug, a BRD or an enhancement, (2) which files in this repository are most likely involved, (3) whether it has testable acceptance criteria, and (4) up to three questions the author should answer before work starts. Do not change any code and do not open a pull request.
    ```

    > [!WARNING]
    > **Never put secrets in an automation prompt.** Prompts are stored and may be visible to people who can see the automation.

8. 🧭 Click **Create**.
9. 🧭 **Test it** by creating an issue. [Open a new issue](#){ data-launch="github" data-repo="api" data-path="issues/new" } with:

    - **Title:** `Passengers see the wrong gate after a gate change`
    - **Body:**

      ```text
      After PATCH /api/flights/AI-503/gate the flight shows the new gate, but the SMS says the old gate. Not sure which file builds the message.
      ```

10. 👀 **You should see**, within a few minutes, a **comment from Copilot** on the issue that (1) calls it a **bug**,
    (2) names likely files such as `src/services/gateChangeService.ts`, (3) says there are **no acceptance criteria**, and (4) asks up to three questions.
11. 🧭 In the app, open **Automations → Issue triage → run history** and confirm one run.

### Part C: manage them (5 min)

12. 🧭 Open each automation and find the **pause / disable** control. **Pause both now** if you are not continuing today.
13. 🧭 Optional: edit the local automation, set **Trigger** to **Daily at 08:30**, and note that cloud automations also offer
    **schedule**, **pull request opened** and **pull request synchronized** triggers.

## ✅ Checkpoint

- [ ] **Morning ops digest** ran once and produced a digest session.
- [ ] **Issue triage** exists, runs in the **Cloud**, and its trigger is **Issue created**.
- [ ] Your test issue received a **Copilot triage comment** with all four parts.
- [ ] You know which automation needs your computer on and which does not.

## If something goes wrong

| Problem | Fix |
|---|---|
| **Cloud** is not offered as "where it runs" | Cloud automations need the cloud agent, a **private or internal** repo, and the organization's **Enable automations** policy. See the [admin checklist](admins.md). |
| The shortcut button leaves some fields empty | Deep links cannot set everything. Fill the table values by hand. |
| No comment appears after 5 minutes | Open the automation's run history for an error. Check the per-run credit limit is at least 30. |
| The comment includes code changes | Edit the prompt: add `Never modify code.` and run again with a new issue. |
| The digest is empty | You have no open pull requests. Leave one of the module 3 or 4 pull requests open, or add a `priority: high` issue. |

## What you learned

- **Local** automations are for things that need your machine (your files, your tools). **Cloud** automations are for team
  chores that should not depend on a laptop.
- Triggers turn a prompt into a **repeatable chore**. A tight prompt ("ONE comment", "do not change code") keeps it safe and cheap.
