# 10. Build a canvas

<span class="time">30 min</span> &nbsp; **You need:** module 7 done (`main` of your API repo has all the merged code). Node and `npm ci` already worked in module 2.

## Goal

Ask Copilot to build a **canvas**: a live panel **inside the Copilot app** that shows data from the running API.
You will create **"Delay desk"**, a read-only table of every delayed flight, longest delay first.

> [!NOTE]
> A **canvas** is a small extension (a manifest plus some code) that the app loads next to your chat. It can be scoped to
> **one repository** (stored in the repo under `.github/extensions/`) or to **you** (stored in your home folder, available
> in every repository). You will use **repository scope**.

## Steps

### Part A: start the API so the canvas has data (4 min)

1. 🧭 In a terminal:

    ```text
    cd workshop-flight-ops-api
    git checkout main
    git pull
    npm ci
    npm run dev
    ```

2. 👀 **You should see** the server listening on port **3000**. Leave this terminal open.
3. 🧭 In a **second terminal** check the data the canvas will use (Windows PowerShell: `curl.exe`):

    ```text
    curl -s "http://localhost:3000/api/flights?status=DELAYED"
    ```

    👀 **You should see** JSON with **four** delayed flights: `AI-915` (75 min), `AI-503` (40), `AI-127` (35), `AI-2803` (25).

### Part B: ask Copilot to build the canvas (10 min)

4. 🧭 In the app click **New** and choose:

    | Setting | Value |
    |---|---|
    | **Repository** | `workshop-flight-ops-api` |
    | **Environment** | **This computer** |
    | **Workspace** | **New worktree** |
    | **Mode** | **Interactive** |

5. 🧭 Paste this prompt exactly (it starts with the slash command `/create-canvas`) and send:

    ```text
    /create-canvas Build a repo-scoped canvas named 'Delay desk' for this repository. It shows every delayed flight from the running API (GET http://localhost:3000/api/flights?status=DELAYED) as a table with flight number, destination, gate and delay minutes, sorted by delay with the longest first. Highlight rows with a delay over 60 minutes in red. Add a Refresh button. Make it read-only, keep the API key out of the page, and tell me how to start the API so the canvas has data.
    ```

6. 👀 **You should see** Copilot ask a question or two (for example, scope or display name). Answer **Repository** scope and
   **Delay desk**. Then it creates files under `.github/extensions/` (a manifest `extension.json` and code).
7. 🧭 Approve the file writes if the app asks for permission.

### Part C: open and test your canvas (8 min)

8. 🧭 Open the canvas: Copilot normally opens it for you. If not, click **Customize** in the sidebar, then **Browse → Canvas**,
   and click **Delay desk**.
9. 👀 **You should see** a panel with a table of four delayed flights, the **AI-915** row (75 minutes) in **red** and at the
   top, plus a **Refresh** button.
10. 🧭 Make the data change. In your second terminal delay another flight:

    ```text
    curl -s -X PATCH -H "x-api-key: dev-ops-key" -H "content-type: application/json" -d "{\"status\":\"DELAYED\",\"delayMinutes\":90}" http://localhost:3000/api/flights/AI-805/status
    ```

11. 🧭 Click **Refresh** in the canvas. 👀 **You should see** **AI-805** at the **top** in red (90 minutes), five rows in total.
12. 🧭 Confirm it is read-only: the canvas has no buttons that change flights.

### Part D: improve it with one more prompt (6 min)

13. 🧭 In the same session send:

    ```text
    Add a search box that filters the table by destination city, and show "N delayed flights" above the table. Keep everything read-only.
    ```

14. 🧭 Reload the canvas. 👀 **You should see** a search box. Type `Mumbai`: only matching rows remain, and the counter changes.
15. 🧭 Look at what Copilot created:

    ```text
    cd workshop-flight-ops-api
    git worktree list
    ```

    Open the **worktree** path that belongs to this session in a file browser and look inside `.github/extensions/`.
    👀 You should see a folder for your canvas with a manifest (`extension.json`) and its code.

    > [!TIP]
    > Curious what a more advanced canvas looks like? In the **workshop** repository, the folder `solutions/canvas/gate-board/`
    > holds a "Gate board" canvas that also performs actions (re-assigning a flight to another gate through the API).

### Part E (optional): share it

16. 🧭 Ask Copilot: `Commit the Delay desk canvas on a branch and open a pull request.` Teammates who clone the repo then get the canvas too.

## ✅ Checkpoint

- [ ] A canvas called **Delay desk** opens inside the Copilot app.
- [ ] It lists delayed flights, longest first, with delays over 60 minutes in **red**.
- [ ] After you delayed AI-805, **Refresh** showed it at the top.
- [ ] The search box filters by destination city.
- [ ] You can name the two scopes of a canvas (**repository** and **user**).

## If something goes wrong

| Problem | Fix |
|---|---|
| `/create-canvas` is not recognised | Update the app. Type `/` in the prompt box to see the available commands. |
| **Customize → Browse → Canvas** is missing or empty | Canvases and extensions may be disabled by your organization. See the [admin checklist](admins.md). |
| The canvas is empty or says it cannot reach the API | The API is not running on port 3000. Start it (Part A), then click **Refresh**. |
| Copilot put the API key in the page | Reply: `Remove the API key. This canvas only needs the public GET /api/flights endpoint.` |
| The canvas does not appear after Copilot finished | Click **Customize → Browse → Canvas**, or ask: `Reload extensions and open the Delay desk canvas.` |
| Port 3000 was busy | Run the API on another port (`PORT=3100 npm run dev`) and tell Copilot the new URL. |

## What you learned

- You can **extend the app itself** with a prompt: a canvas is code Copilot writes and the app hosts.
- Scope decides **who gets it**: one repo, or everywhere you work.
- Read-only by default is a good safety habit for anything that talks to a real system.
