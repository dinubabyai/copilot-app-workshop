# 11. Clean up

<span class="time">10 min</span> &nbsp; **You need:** nothing more to build. Do this when you are finished (or at the end of the day).

## Goal

Stop everything that could keep running or cost credits, and delete the practice repositories.

## Steps

### Part A: in the Copilot app

1. 🧭 Click **Automations**. For **Morning ops digest** and **Issue triage**: open each and **pause / disable** it, then **delete** it.
2. 🧭 Click **Projects**. Open **Delay reasons** and **delete the project** (this also removes its Library files from the project).
3. 🧭 Click **Sessions**. Stop any session that is still running and **archive** the rest (optional but tidy).
4. 👀 **You should see** no running sessions and no automations.

### Part B: delete the repositories

5. 🧭 Deleting a repository needs one extra permission. Grant it:

    ```text
    gh auth refresh --scopes delete_repo
    ```

    Approve in the browser.

6. 🧭 In the workshop folder run:

    ```text
    node scripts/workshop.mjs teardown
    ```

7. 🧭 It lists the two repositories. Type `y`.
8. 👀 **You should see** `✓ deleted YOUR-USERNAME/workshop-flight-ops-api` and the same for `…-web`.

    > [!NOTE]
    > Created the repos with `--owner YOUR-ORG` or `--prefix`? `teardown` remembers (it reads `.workshop/state.json`).
    > Lost that file? Delete by hand: `gh repo delete OWNER/NAME --yes` for each repo.

### Part C: your computer

9. 🧭 Delete the local clones. macOS / Linux:

    ```text
    rm -rf ~/workshop/workshop-flight-ops-api ~/workshop/workshop-flight-ops-web
    ```

    Windows PowerShell:

    ```text
    Remove-Item -Recurse -Force "$HOME\workshop\workshop-flight-ops-api","$HOME\workshop\workshop-flight-ops-web"
    ```

    (Use the folder where you cloned them in module 2.)

10. 🧭 Optional: remove the extra permission again:

    ```text
    gh auth refresh --remove-scopes delete_repo
    ```

11. 🧭 Check the repos are gone:

    ```text
    gh repo view YOUR-USERNAME/workshop-flight-ops-api
    ```

12. 👀 **You should see** an error such as `Could not resolve to a Repository`.

## ✅ Checkpoint

- [ ] Both automations are deleted.
- [ ] The **Delay reasons** project is deleted.
- [ ] `teardown` printed `deleted` for both repositories, and `gh repo view` cannot find them.
- [ ] The local clones are removed.

## If something goes wrong

| Problem | Fix |
|---|---|
| `teardown` says `delete_repo` scope is missing | Run step 5, then `teardown` again. |
| `No workshop state found` | Delete each repo by hand: `gh repo delete YOUR-USERNAME/workshop-flight-ops-api --yes` (and `…-web`). |
| The organization forbids deleting repositories | Ask an org owner to delete them, or archive them: `gh repo archive OWNER/NAME --yes`. |
| Pull requests from Copilot are still open elsewhere | They disappear with the repository. |

## What you learned

Automations and cloud sessions can keep using credits after you leave, so **stopping them is part of the exercise**.

**You finished the workshop.** 🎉 Keep the [cheat sheet](cheatsheet.md) handy.
