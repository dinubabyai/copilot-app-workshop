# 1. Install the Copilot app

<span class="time">10 min</span> &nbsp; **You need:** module 0 done.

## Goal

Install the **GitHub Copilot app**, sign in, and learn where everything is.

## Steps

### Part A: download and install

1. 🧭 Open <https://github.com/features/ai/github-app> and download the app for your computer, or use a direct link:

    | Your computer | Direct download |
    |---|---|
    | macOS, Apple silicon (M1 or newer) | <https://gh.io/copilot-app-mac> |
    | macOS, Intel | <https://gh.io/copilot-app-mac-intel> |
    | Windows, x64 | <https://gh.io/copilot-app-win64> |
    | Windows, ARM | <https://gh.io/copilot-app-win-arm> |
    | Linux | <https://gh.io/copilot-app-linux> |

2. 🧭 Install it the normal way for your system: macOS — open the downloaded file and drag the app to
   **Applications**; Windows — run the installer; Linux — install the downloaded package.
3. 🧭 Start **GitHub Copilot** from your Applications / Start menu / launcher.

### Part B: sign in

4. 🧭 On the welcome screen choose **Sign in with GitHub**. Your browser opens; approve the request and return to the app.
5. 🧭 **GitHub Enterprise Cloud with data residency?** On the sign-in screen choose **GitHub Enterprise Cloud** and
   enter your `*.ghe.com` host instead.
6. 👀 **You should see** the app's main window with a left sidebar and a prompt box in the middle.

### Part C: take a 2-minute tour

7. 🧭 Find these items in the left sidebar. Hover over each one if the label is hidden:

    | Item | What it is for | Module |
    |---|---|---|
    | **New** | Start a new session | 3, 4 |
    | **Pull requests** | See and act on your pull requests | 5, 6, 7 |
    | **Issues** | See and act on your issues | 4 |
    | **Automations** | Scheduled or event-driven Copilot runs | 8 |
    | **Customize** | Agents, skills, tools and **canvases** | 10 |
    | **Projects** | Group several repos and sessions toward one goal | 9 |
    | **Sessions** | All your sessions, running and finished | all |

    > [!NOTE]
    > The app is updated often. If a label is slightly different, look for the item with the same icon or purpose.

8. 🧭 Click **New**. In the prompt area, find the **model picker** (it shows the current model name) and open it.
9. 👀 **You should see** a model called **Copilot Fusion**. Select it, then look for the effort setting
   (**Standard**, **High**, **Max**). Hover over the effort name to see which models it uses. You will use this in module 3.
10. 🧭 Without choosing a repository, type `In one sentence, what can you help me with?` and send it.
11. 👀 **You should see** a short answer from Copilot. The app works.

## ✅ Checkpoint

- [ ] The app is installed and you are signed in.
- [ ] You can see **New**, **Pull requests**, **Issues**, **Automations**, **Customize**, **Projects** and **Sessions** in the sidebar.
- [ ] **Copilot Fusion** appears in the model picker.
- [ ] Copilot answered your first message.

## If something goes wrong

| Problem | Fix |
|---|---|
| The download link does nothing | Use the page <https://github.com/features/ai/github-app> and pick your system there. |
| macOS says the app cannot be opened | Open **System Settings → Privacy & Security**, scroll down and click **Open Anyway**. |
| "Copilot app is disabled by your organization" | Your admin must enable the **GitHub Copilot app** policy: send them the [admin checklist](admins.md). |
| **Copilot Fusion** is missing | Your plan or org policy does not include it. Pick any other model and continue; in module 3 do the *Standard vs High* comparison with two different models instead. |
| Sign-in loops in the browser | Sign out of GitHub in the browser, sign in again, and retry from the app. |

## What you learned

The app is a workspace for many parallel Copilot **sessions**, not just a chat window. Sessions, pull requests, issues,
automations, projects and canvases all live in one place.
