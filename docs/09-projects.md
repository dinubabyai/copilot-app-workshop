# 9. Projects: ship one feature across two repos

<span class="time">45 min</span> &nbsp; **You need:** module 2 done. Both repos open in the app.

## Goal

Use a **Project** to deliver one feature end to end across **two repositories**:

> **Delay reasons.** The API stores *why* a flight is delayed (**BRD FOPS-API-003**, API issue **#4**); the departures board
> shows it (**BRD FOPS-WEB-004**, web issue **#1**). The web work depends on the API's contract.

A **Project** groups repos, files and many sessions under one goal, and a coordinator splits the work into child sessions.

## Steps

### Part A: read both BRDs (7 min)

1. 🧭 Read [API issue #4](#){ data-launch="github" data-repo="api" data-path="issues/4" } (BRD FOPS-API-003) — sections 4 and 5.
2. 🧭 Read [web issue #1](#){ data-launch="github" data-repo="web" data-path="issues/1" } (BRD FOPS-WEB-004) — sections 4 and 6.
3. 🧭 Write down the **shared contract** that both BRDs depend on. (Answer: the field is `delayReason`; values are `WEATHER`, `ATC`,
   `TECHNICAL`, `CREW`, `LATE_INBOUND`; the web labels are *Weather*, *Air traffic control*, *Technical*, *Crew*, *Late inbound aircraft*.)

### Part B: create the Library notes file (5 min)

A project has a **Library** where you keep files every session in the project can read.

4. 🧭 On your computer create a text file named **`delay-reason-rollout.md`** (any folder) and paste:

    ```text
    # Delay reason rollout notes

    ## Goal
    Passengers see WHY a flight is delayed. The API stores the reason (BRD FOPS-API-003); the web board shows it (BRD FOPS-WEB-004).

    ## Contract (the API is the source of truth)
    - Field: delayReason = WEATHER | ATC | TECHNICAL | CREW | LATE_INBOUND, or null.
    - Always present in flight responses; only accepted on PATCH /api/flights/:flightNumber/status when status is DELAYED.
    - Seed data: AI-503 WEATHER, AI-2803 LATE_INBOUND, AI-915 ATC, AI-127 TECHNICAL.

    ## Labels shown to passengers (web)
    WEATHER = Weather, ATC = Air traffic control, TECHNICAL = Technical, CREW = Crew, LATE_INBOUND = Late inbound aircraft.

    ## Order of work
    1. API first: migration 004_delay_reason with backfill and rollback.
    2. Web second, against the contract above. The web app must keep working with the old API and with its offline mock data.

    ## Rules for every pull request
    - CI green (build-and-test).
    - Description says "Closes #<issue>" and links the pull request in the other repository.
    - Never log passenger data. No new dependencies.
    - Do not merge anything: a human reviews first.
    ```

### Part C: create the project (8 min)

5. 🧭 In the sidebar click **Projects → New project**.
6. 🧭 Fill it in:

    | Field | Value |
    |---|---|
    | **Name** | `Delay reasons` |
    | **Repositories** | `workshop-flight-ops-api` **and** `workshop-flight-ops-web` |

    Shortcut that fills name and both repos (**do not send the prompt yet**):

    [Create the project](#){ data-launch="project" data-name="Delay reasons" .md-button .md-button--primary }

7. 🧭 Open the project's **Library** and click **Add file**. Choose `delay-reason-rollout.md`.
8. 👀 **You should see** the file listed in the Library.

### Part D: give the project its goal (5 min)

9. 🧭 In the project's prompt box paste and send:

    ```text
    Goal: ship delay reasons end to end across the API and web repositories. Use the rollout notes in this project's Library (delay-reason-rollout.md), API issue #4 (BRD FOPS-API-003) and web issue #1 (BRD FOPS-WEB-004). Start one session per repository, API first because the web work depends on its contract. Each session must open a pull request with passing CI whose description says 'Closes #<issue>'. Do not merge anything. Report back with the pull request links and anything that needs my decision.
    ```

10. 👀 **You should see** the project start **two child sessions** (one per repository). Use the **Overview** tabs:

    | Tab | Meaning |
    |---|---|
    | **Needs input** | A session is waiting for **you**. Answer it. |
    | **Open** | Sessions that exist |
    | **Working** | Sessions currently running |
    | **Done** | Finished |

    > [!TIP]
    > You can also type `/orchestrate` in a project to make the coordinator split a big goal into child sessions itself.

11. 🧭 Answer anything in **Needs input**. Typical questions: *which reasons are allowed* (answer: see the Library file) or
    *should the filter `?delayReason=` be included* (answer: `Yes, it is a "Should" in the BRD`).

### Part E: review and verify (15 min)

12. 🧭 Wait until both child sessions reach **Done**. Open the **pull requests** they created (project overview lists them).
13. 🧭 Check each: `build-and-test` **green**, description says `Closes #4` (API) / `Closes #1` (web), and it links the other pull request.
14. 🧭 Check out **both** branches in two terminals:

    ```text
    cd workshop-flight-ops-api
    gh pr list --search "delay reason" --state open
    gh pr checkout PR-NUMBER-FROM-THE-LIST
    npm ci
    npm test
    npm run dev
    ```

    ```text
    cd workshop-flight-ops-web
    gh pr list --search "delay reason" --state open
    gh pr checkout PR-NUMBER-FROM-THE-LIST
    npm ci
    npm test
    npm run dev
    ```

15. 👀 **You should see** the tests pass in both repos, a line saying the API is listening on port 3000 in the first terminal, and a Vite
    URL `http://localhost:5173` in the second.

    > [!NOTE]
    > Want to run the browser tests too? `npm run test:e2e` in the web repo uses the **offline demo data**, so **stop the API first**.
    > (Ctrl+C in the API terminal, run the tests, then start the API again.)

16. 🧭 Prove the API side:

    ```text
    curl -s http://localhost:3000/api/flights/AI-503
    ```

    👀 **You should see** `"delayReason":"WEATHER"` in the JSON. Then record a new delay with a reason and one **invalid** call:

    ```text
    curl -s -X PATCH -H "x-api-key: dev-ops-key" -H "content-type: application/json" -d "{\"status\":\"DELAYED\",\"delayMinutes\":45,\"delayReason\":\"CREW\"}" http://localhost:3000/api/flights/AI-173/status
    curl -s -X PATCH -H "x-api-key: dev-ops-key" -H "content-type: application/json" -d "{\"status\":\"BOARDING\",\"delayReason\":\"CREW\"}" http://localhost:3000/api/flights/AI-805/status
    ```

    👀 **You should see** the first return `"delayReason":"CREW"`, the second a `400` with `VALIDATION_ERROR` mentioning `delayReason`.
17. 🧭 Prove the web side. Open <http://localhost:5173> in your browser.
    👀 **You should see** the **AI-503** card showing **Reason: Weather**, **AI-915** showing **Reason: Air traffic control**, and
    **no "offline" indicator** (it is reading the real API, not its demo data). Open the `AI-173` card: it now says **Reason: Crew**.
18. 🧭 Resize the browser window to phone width (480 px or narrower). 👀 **You should see** the **Reason** line readable and **not** touching the delay badge or the gate number.
    (The red badge may still sit on top of the gate number: that is the **separate bug** from module 4, which you did not merge.)
19. 🧭 Stop both servers with **Ctrl+C**.

## ✅ Checkpoint

- [ ] The **Delay reasons** project contains both repos and the Library file.
- [ ] Two pull requests (API and web) exist, both with `build-and-test` **green** and `Closes #…` in the description.
- [ ] The API returns `delayReason` (`WEATHER` for AI-503; `400` for the invalid combination).
- [ ] The board shows **Reason: Weather** on AI-503 with **no** offline indicator, and the reason line does not collide with the badge or gate on a narrow window.

> [!WARNING]
> **Do not merge** these pull requests (they would clash with leftovers from modules 3 and 4). You delete everything in module 11.

## If something goes wrong

| Problem | Fix |
|---|---|
| **Projects** is missing in the sidebar | Projects is a preview feature; update the app, or ask your admin about preview features. |
| No **Library** tab | Update the app. As a fallback, put the notes in the prompt itself. |
| The web session ran before the API contract existed | Tell the project: `The web session must follow the contract in the Library file. Re-check it against the API pull request.` |
| The board shows an **offline** indicator | The API is not running on port 3000. Start it (step 14, first terminal). |
| The reason shows on the board but not on the flight page | Tell the web session: `FR-4: the flight detail page must show the same reason line. Add it and a test.` |
| A child session failed | Open it from **Open / Done**, read the last message and reply with the fix. |

## What you learned

- A **Project** keeps repos, shared notes (the Library) and many sessions under **one goal**.
- The **contract** (field name, values, labels) is the thing that must be written down once so two repos agree.
- You supervise by exception: only **Needs input** needs you.
