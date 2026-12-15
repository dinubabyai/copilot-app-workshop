# 3. Fusion: implement a BRD

<span class="time">45 min</span> &nbsp; **You need:** module 2 done (API repo open in the app, `npm test` passes locally).

## Goal

Turn **BRD FOPS-API-001 (issue #1)** into a tested pull request: first a **plan** with **Copilot Fusion**, then the
implementation, then your own verification.

## The requirement in one paragraph

> A duty manager must see, **in one request**, which gates are free for a flight before moving it.
> New endpoint `GET /api/flights/:flightNumber/gate-options` returns one entry per gate with `available`, `current`
> and `conflicts`, reusing the **existing 45-minute gate rule**. Read the full BRD before you start:
> [open issue #1](#){ data-launch="github" data-repo="api" data-path="issues/1" }.

## Steps

### Part A: read the BRD (5 min)

1. 🧭 [Open issue #1](#){ data-launch="github" data-repo="api" data-path="issues/1" } and read sections **4 (requirements)**,
   **7 (edge cases)**, **8 (acceptance criteria)** and **9 (open questions)**.
2. 🧭 Write down (on paper is fine) **one edge case** you think is easy to miss. You will compare it with the plan.

### Part B: plan with Fusion **Standard** (10 min)

3. 🧭 Start the session with one click:

    [Start the planning session](#){ data-launch="session" data-repo="api" data-mode="plan" data-prompt="fusionPlan" .md-button .md-button--primary }

    **Or set it up by hand:** click **New** and choose

    | Setting | Value |
    |---|---|
    | **Repository** | `workshop-flight-ops-api` |
    | **Environment** | **This computer** |
    | **Workspace** | **New worktree** |
    | **Mode** | **Plan** |
    | **Model** | **Copilot Fusion** → effort **Standard** |

    and paste this prompt:

    ```text
    Read issue #1 (BRD FOPS-API-001: conflict-aware gate options) in this repository, and AGENTS.md. Do not write any code yet. Produce an implementation plan: the files you would change, the exact response shape, how you will reuse the existing 45-minute gate rule instead of copying it, the tests you will write from the acceptance criteria, and any open questions or ambiguities in the BRD.
    ```

4. 🧭 If the one-click link filled the prompt but the settings above are not selected, set them now, then press **Send**.
5. 👀 **You should see** Copilot read the issue and `AGENTS.md`, then write a plan. **No files change** in Plan mode.
6. 🧭 Copilot will probably ask the BRD's open questions (section 9). Answer with this text:

    ```text
    Decisions: put the logic in GateChangeService next to findConflicts so the rule is shared; list conflicts sorted by minutesApart ascending, then flight number; minutesApart is an absolute whole number of minutes.
    ```

7. 🧭 **Score the plan.** Tick what it contains:

    - [ ] Changes `src/routes/flights.ts`, `src/routes/schemas.ts`, `src/services/gateChangeService.ts`,
          `docs/openapi.yaml`, `README.md` and adds a test file
    - [ ] **Reuses** `GATE_TURNAROUND_MINUTES` / `findConflicts` (does not write `45` again)
    - [ ] Handles **AI-915**: its *current* gate is itself unavailable (`current: true` **and** `available: false`)
    - [ ] Handles exactly 45 minutes apart (**not** a conflict)
    - [ ] Covers `401`, `400`, `404`, `409` and `?availableOnly=true`
    - [ ] Says that unknown `availableOnly` values return `400`

### Part C: compare with Fusion **High** (10 min, recommended)

8. 🧭 Click **New** and create the same session again (same repo, **Plan** mode, same prompt), but choose
   **Copilot Fusion → High**. Answer the same questions with the same text.
9. 🧭 Fill in this table from the two plans:

    | | Standard | High |
    |---|---|---|
    | Files listed | | |
    | Questions asked | | |
    | Edge cases found (AI-915? 45-minute boundary?) | | |
    | Tests proposed | | |
    | Time to answer | | |

    > [!TIP]
    > Higher effort costs more AI credits and takes longer. It usually pays off on **ambiguous or risky** work
    > (planning, tricky logic) and is wasted on trivial edits. Hover over the effort name to see which models it uses.
    > If you do not have Fusion, compare any two different models.

10. 🧭 Pick the plan you trust more. **Archive the other session** so you do not mix them up.

### Part D: implement (15 min)

11. 🧭 In the session you chose, approve the plan and continue in **Interactive** mode (use the **approve / continue**
    choice Copilot shows, or switch **Mode** to **Interactive**).
12. 🧭 Set tool permissions to **Assisted** (or keep the default), then send:

    ```text
    Implement the plan for issue #1. Follow AGENTS.md and .github/copilot-instructions.md. Make npm run lint, npm run typecheck, npm test and npm run build pass, update docs/openapi.yaml and the README endpoint table, then open a pull request whose description says 'Closes #1'.
    ```

13. 👀 **You should see** Copilot edit files, run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`
    (it may ask your permission the first time), fix anything that fails, and open a pull request.
14. 🧭 While it works, open the **Changes** / diff view of the session and read the new service method. Does it
    reuse `findConflicts`? That is the most important line of the BRD.

### Part E: verify it yourself (10 min)

15. 🧭 In the app, open the **Pull requests** page and open the new pull request. Note its number (it will be **#12**
    if you did not create other pull requests). In your terminal:

    ```text
    cd workshop-flight-ops-api
    gh pr checkout 12
    npm ci
    npm test
    ```

16. 👀 **You should see** all tests pass, with **more than 57** tests now.
17. 🧭 Start the API in this terminal:

    ```text
    npm run dev
    ```

    👀 **You should see** a line saying the server is listening on port 3000.

18. 🧭 Open a **second terminal** and ask for the free gates for AI-503. (Windows PowerShell: write `curl.exe`, not `curl`.)

    ```text
    curl -s -H "x-api-key: dev-ops-key" "http://localhost:3000/api/flights/AI-503/gate-options?availableOnly=true"
    ```

19. 👀 **You should see** JSON listing **six** gates, all with `"available":true`: gates `12` (`"current":true`), `10`, `11`, `15`, `16`, `18`.
    Gates `14` and `17` are missing because they conflict with flights **AI-143** and **AI-439**.

20. 🧭 Check the error cases:

    ```text
    curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/flights/AI-503/gate-options"
    curl -s -o /dev/null -w "%{http_code}\n" -H "x-api-key: dev-ops-key" "http://localhost:3000/api/flights/AI-101/gate-options"
    curl -s -o /dev/null -w "%{http_code}\n" -H "x-api-key: dev-ops-key" "http://localhost:3000/api/flights/AI-9999/gate-options"
    curl -s -o /dev/null -w "%{http_code}\n" -H "x-api-key: dev-ops-key" "http://localhost:3000/api/flights/FOO/gate-options"
    ```

21. 👀 **You should see** `401`, `409`, `404`, `400` — one per line, in that order.
22. 🧭 Stop the server with **Ctrl+C**. Then prove the rule is **reused, not copied**:

    ```text
    git grep -n "GATE_TURNAROUND_MINUTES" -- src
    ```

    👀 **You should see** the constant used in the **new** method as well as in the existing gate-change code.

### Part F (optional stretch): a second opinion

23. 🧭 This repo has custom agents in `.github/agents/` (`spec-writer`, `implementer`, `test-writer`,
    `security-reviewer`). In your session send:

    ```text
    Use the security-reviewer agent to review the changes on this branch and list anything that could leak passenger data or bypass the API key.
    ```

## ✅ Checkpoint

- [ ] You compared two plans (or two models) and chose one.
- [ ] A pull request exists that says `Closes #1`, and its `build-and-test` check is **green**.
- [ ] `npm test` passes on the pull request branch with more than 57 tests.
- [ ] AI-503 returns six free gates and 14 and 17 are unavailable.
- [ ] The four error calls returned `401`, `409`, `404`, `400`.
- [ ] `git grep` shows `GATE_TURNAROUND_MINUTES` used by your new code (no copied `45`).

> [!WARNING]
> **Do not merge** this pull request. Modules 5–7 use pull requests **#10** and **#11**, and merging this one first
> would create extra conflicts. You will delete everything in module 11.

## If something goes wrong

| Problem | Fix |
|---|---|
| **Copilot Fusion** is not in the model picker | Your plan or org policy lacks it. Use any model. See [Troubleshooting](troubleshooting.md). |
| Copilot starts writing code in Plan mode | Say: `Stop. Do not change files. Only write the plan.` |
| The plan copies the number 45 | Reply: `Do not copy the number. Reuse GATE_TURNAROUND_MINUTES and findConflicts.` |
| `npm test` fails after the implementation | Paste the failure into the session and say `Fix this without weakening any test.` |
| It changed `PATCH …/gate` behaviour | Reply: `Revert any change to PATCH /gate behaviour. This endpoint must be read-only.` |
| The pull request number is not 12 | Use the number you see on the **Pull requests** page. |
| `gh pr checkout` fails | Run `gh auth status`; make sure you are inside the `workshop-flight-ops-api` folder. |
| Port 3000 is busy | Stop the other program, or run `PORT=3100 npm run dev` (PowerShell: `$env:PORT=3100; npm run dev`) and use 3100 in the URLs. |

## What you learned

- **Plan mode** makes Copilot think before it edits; you review a plan, not a diff.
- **Fusion effort** is a dial: spend more on ambiguous, risky work.
- A good BRD (numbered requirements, edge cases, acceptance criteria) lets you **verify** Copilot's work mechanically.
