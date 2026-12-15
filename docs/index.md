# GitHub Copilot app workshop

Learn the **GitHub Copilot app** by doing real work: you will implement a **business requirements document (BRD)
written as a GitHub issue**, hand work to the **cloud agent**, **review** and **fix** a broken pull request,
**merge** it automatically, and set up **automations**, a **project** and a **canvas** — all on a realistic
flight-operations codebase, in **your own GitHub account** with **your own Copilot licence**.

> [!NOTE]
> **Nothing here touches anyone else's repositories.** A setup command creates **two brand-new private repositories
> in your account**, filled with sample code, issues and pull requests. You can delete them at the end.

## What you will build

You will work on **Flight Ops**, a departures-board system for a busy airport:

| Repository (created for you) | What it is | Stack |
|---|---|---|
| `workshop-flight-ops-api` | REST API: flights, gates, passengers, notifications | TypeScript, Express, Vitest |
| `workshop-flight-ops-web` | Departures board for passengers | React, Vite, Vitest, Playwright |

Each repository arrives with **BRD issues**, **bug reports**, a **CI workflow** and — in the API repo — **two pull
requests** that are deliberately broken or about to conflict, so you have something real to review, fix and merge.

## The path

| # | Module | You will | Time |
|---|---|---|---|
| 0 | [Prerequisites](00-prerequisites.md) | Check your licence, policies and tools | 10 min |
| 1 | [Install the Copilot app](01-install.md) | Install it and sign in | 10 min |
| 2 | [Create your practice repos](02-setup-repos.md) | Run one command; open the repos in the app | 15 min |
| 3 | [Fusion: implement a BRD](03-fusion-brd.md) | Plan and build a feature from a BRD with **Copilot Fusion** | 45 min |
| 4 | [Cloud agent](04-cloud-agent.md) | Implement a second BRD and two bugs in the cloud | 40 min |
| 5 | [Code review](05-code-review.md) | Get Copilot to review a flawed pull request | 25 min |
| 6 | [Fix CI and review comments](06-fix-ci-and-comments.md) | Turn red CI and review comments green in the app | 30 min |
| 7 | [Agent Merge and auto-merge](07-agent-merge.md) | Merge safely; resolve a conflict | 30 min |
| 8 | [Automations](08-automations.md) | Create one local and one cloud automation | 30 min |
| 9 | [Projects](09-projects.md) | Ship one feature across **two repos** | 45 min |
| 10 | [Build a canvas](10-canvas.md) | Create your own live panel in the app | 30 min |
| 11 | [Clean up](11-cleanup.md) | Delete everything | 10 min |

**Total: about 5 hours.** Short on time? Do **0, 1, 2, 3, 5, 6, 7** (about 2.5 hours) and come back for the rest.

## How to follow this guide

1. **Do the steps in order.** Every module ends with a **Checkpoint**. If you cannot tick every box, do not move on —
   open *If something goes wrong* at the bottom of the page.
2. **Fill in your settings** in the box under the page title. The site then writes your username into every command and
   turns the **Open in the Copilot app** buttons into working one-click links.
3. **Copy prompts exactly.** Prompts are in grey boxes with a copy button (top-right of the box).
4. Look for these markers:

    - 🧭 **Do this** — an action. Numbered steps are always actions.
    - 👀 **You should see** — what the screen or terminal should show after the step.
    - ✅ **Checkpoint** — a test you must pass before continuing.

> [!TIP]
> **What is a BRD?** A **business requirements document** states *why* something is needed, what is in and out of
> scope, numbered requirements (**Must / Should / Could**), the exact response format and **acceptance criteria**.
> In this workshop the BRDs are GitHub issues, and your job is to turn them into working, tested pull requests with
> Copilot — exactly what you do at work.

## Words you will see

| Word | Meaning |
|---|---|
| **Session** | One conversation with Copilot about one task, in the Copilot app |
| **Environment** | Where a session runs: **This computer** or **Cloud** |
| **Mode** | **Interactive** (asks you often), **Plan** (plans first, no code), **Autopilot** (works on its own) |
| **Fusion** | A model choice that combines several models; effort levels **Standard**, **High**, **Max** |
| **Worktree** | A separate checkout of your repo so a session never disturbs your own files |
| **Agent Merge** | A switch on a pull request that keeps fixing CI, review comments and conflicts, then merges |
| **Canvas** | A live panel inside the app, built by Copilot |
