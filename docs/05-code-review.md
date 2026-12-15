# 5. Code review

<span class="time">25 min</span> &nbsp; **You need:** modules 2 done. (Module 3 and 4 pull requests can stay open.)

## Goal

Ask **Copilot code review** to review pull request **#10**, a feature that was "written in a hurry", then measure how
much it caught.

## The pull request you will review

**API pull request #10: "feat: let passengers re-send their boarding pass"** adds
`POST /api/bookings/:pnr/boarding-pass/resend`. Its CI is **red** on purpose. It also hides several problems that a
good reviewer would flag. You will find out which ones Copilot sees.

## Steps

### Part A: look at it yourself first (8 min)

1. 🧭 Open the pull request in the Copilot app:

    [Open pull request #10 in the app](#){ data-launch="pull" data-repo="api" data-number="10" .md-button .md-button--primary }

    **Or:** click **Pull requests** in the sidebar and choose `feat: let passengers re-send their boarding pass`.
    (On github.com: [open pull request #10](#){ data-launch="github" data-repo="api" data-path="pull/10" }.)

2. 👀 **You should see** the pull request with a failing `build-and-test` check and a **blocked merge button** — your
   repository's rule only allows merging when `build-and-test` is green.
3. 🧭 Open the failed check and expand the **npm test** step. 👀 **You should see** exactly **2** failing tests:
   `accepts the request and reports how many notifications were queued` and
   `records a BOARDING notification for every preferred channel`.
4. 🧭 Open **Files changed** and read `src/routes/operations.ts` (the new route, at the bottom). **Before** asking
   Copilot, write down every problem you can spot. Hints: look at the log line, the first line of the route, the
   notification `kind`, the status code, and whether the contract files changed.

### Part B: request a Copilot review (7 min)

5. 🧭 In the pull request page's right sidebar, find **Reviewers** and click it (or the gear icon next to it).
6. 🧭 Choose **Copilot**. If you are asked for an **effort** level, choose **Balanced**.
   (Levels: **Lite**, **Balanced**, **Max**, **Adaptive** — more effort, deeper review, more credits.)
7. 👀 **You should see** Copilot appear under **Reviewers** with a "reviewing…" indicator. After a minute or two it posts
   a review with **inline comments** on specific lines.

### Part C: score the review (7 min)

8. 🧭 Open each Copilot comment. For each, decide: **Agree**, **Partly agree** or **Disagree**, and why.
9. 🧭 Fill in this table. The "planted problems" are the five things wrong with this pull request:

    | Planted problem | Found by you | Found by Copilot |
    |---|---|---|
    | A passenger **name and PNR are written into a log message** (personal data leak) | | |
    | The `:pnr` path parameter is **not validated** (other routes use `parseParams(pnrParam, req)`) | | |
    | The notification is queued with the **wrong kind** (`GATE_CHANGE` instead of `BOARDING`) | | |
    | The endpoint answers **200**, but a queued job should answer **202 Accepted** | | |
    | `docs/openapi.yaml` and the README endpoint table are **not updated** | | |

    > [!NOTE]
    > Copilot may find *more* than five things or miss some. Both are normal: that is why a human still decides.

### Part D (recommended): compare effort levels (5 min)

10. 🧭 In **Reviewers**, request Copilot again and choose **Max**.
11. 👀 **You should see** a second review. Compare: did **Max** find something **Balanced** missed? Was it noisier?

### Part E: leave your own review comment (3 min)

12. 🧭 In **Files changed**, click the `+` beside the line `router.post('/bookings/:pnr/boarding-pass/resend', …)` and write:

    ```text
    Should this be rate limited per PNR? A script could spam a passenger with notifications. No code change needed now, but let's note it.
    ```

13. 🧭 Click **Start a review** (or **Add review comment**), then **Review changes → Comment → Submit review**.

    > [!TIP]
    > Want Copilot to review **every** pull request automatically? Repository **Settings → Rules → Rulesets** can request a
    > Copilot review on pull requests, and your personal Copilot settings have an automatic-review option. Not required here.

## ✅ Checkpoint

- [ ] You wrote down your own findings **before** asking Copilot.
- [ ] Pull request #10 has a **Copilot review** with at least **3 inline comments**.
- [ ] You filled in the table (found / missed for each of the 5 problems).
- [ ] You posted one review comment of your own.

## If something goes wrong

| Problem | Fix |
|---|---|
| **Copilot** is not in the Reviewers list | Copilot code review is disabled by policy for your account or org. See the [admin checklist](admins.md). |
| The review never arrives | Wait up to 5 minutes. Remove Copilot as reviewer and request again. |
| The review says only "no comments" | Request again with **Max**, or ask in a comment: `@copilot review this pull request for personal-data leaks and missing validation.` |
| You cannot find **Reviewers** in the app | Open the same pull request on github.com — the right sidebar has **Reviewers** there too. |
| The `build-and-test` check is green | You skipped nothing: re-open the failed run from the **Checks** tab and make sure you are on pull request **#10**, not #11. |

## What you learned

- Copilot review is a **fast first pass**, not a replacement for a human.
- A review comment is just **structured work**: in module 6 you will hand these comments straight back to Copilot to fix.
