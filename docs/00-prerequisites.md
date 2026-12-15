# 0. Prerequisites

<span class="time">10 min</span> &nbsp; **You need:** a computer (macOS, Windows or Linux), a web browser, a GitHub account.

## Goal

Make sure your account, your company policies and your tools are ready, so nothing blocks you halfway through.

## Steps

### Part A: your GitHub account and Copilot licence

1. 🧭 Open <https://github.com/settings/copilot> in your browser.
2. 👀 **You should see** a page titled **GitHub Copilot** that shows your plan (Free, Pro, Pro+, Business or Enterprise)
   and says you have access.

    > [!WARNING]
    > The **Free** plan does not include everything in this workshop (for example the cloud agent and Fusion Max).
    > Use Pro, Pro+, Business or Enterprise.

3. 🧭 **Where does your Copilot licence come from?**

    - **From yourself (Pro / Pro+):** you can create the practice repos in your personal account. Skip to Part B.
    - **From your company (Business / Enterprise):** your administrator controls which Copilot features you can use.
      Send them the [Enterprise admin checklist](admins.md) **today**, and plan to create the practice repos in
      an **organization** where they have enabled the cloud agent (you will pass `--owner YOUR-ORG` in module 2).

### Part B: tools on your computer

4. 🧭 Open a terminal (macOS: **Terminal**; Windows: **PowerShell**; Linux: your terminal) and run:

    ```text
    node --version
    git --version
    gh --version
    ```

5. 👀 **You should see** three version numbers. Node must be **v20 or higher** (v22 recommended).
   If a command is "not found", install it:

    | Tool | Install from |
    |---|---|
    | Node.js 22 | <https://nodejs.org> |
    | Git | <https://git-scm.com/downloads> |
    | GitHub CLI (`gh`) | <https://cli.github.com> |

    Close and reopen the terminal after installing, then repeat step 4.

6. 🧭 Sign in to GitHub from the terminal. **The `workflow` scope is required** because the practice repos contain CI files:

    ```text
    gh auth login --scopes repo,workflow
    ```

    Choose **GitHub.com**, **HTTPS**, **Login with a web browser**, copy the one-time code, paste it in the browser and
    authorise.

    > [!NOTE]
    > **GitHub Enterprise Cloud with data residency (`*.ghe.com`)?** Choose **GitHub Enterprise Cloud** instead and enter
    > your `*.ghe.com` host name. Use `--host YOUR-HOST` on every workshop command.

7. 🧭 Check it worked:

    ```text
    gh auth status
    ```

8. 👀 **You should see** `Logged in to github.com account YOUR-USERNAME` and a list of token scopes that includes
   `repo` and `workflow`.

### Part C: get the workshop

9. 🧭 Choose a folder for the workshop and clone it:

    ```text
    git clone https://github.com/sidlabs-platform/copilot-app-workshop.git
    cd copilot-app-workshop
    ```

10. 🧭 Confirm you are in the right place:

    ```text
    node scripts/workshop.mjs help
    ```

11. 👀 **You should see** a list of commands: `preflight`, `bootstrap`, `status`, `links`, `teardown`.

## ✅ Checkpoint

> [!IMPORTANT]
> Tick every box before you continue.

- [ ] <https://github.com/settings/copilot> shows an active plan (not Free).
- [ ] `node --version` shows v20 or higher.
- [ ] `gh auth status` shows the `repo` and `workflow` scopes.
- [ ] `node scripts/workshop.mjs help` prints the command list.
- [ ] If your licence is from work: your admin has the [checklist](admins.md).

## If something goes wrong

| Problem | Fix |
|---|---|
| `gh: command not found` after installing | Close and reopen your terminal. On Windows, sign out and in if it still fails. |
| `gh auth status` lacks `workflow` | Run `gh auth refresh --scopes repo,workflow` and approve in the browser. |
| `git clone` asks for a password | Run `gh auth setup-git`, then clone again. |
| Node is older than v20 | Install Node 22 from <https://nodejs.org> and reopen the terminal. |

## What you learned

Copilot features depend on your plan and your organization's policies, so you check both *before* starting.
