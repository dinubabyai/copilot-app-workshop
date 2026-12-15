# 6. Fix CI and review comments in the app

<span class="time">30 min</span> &nbsp; **You need:** module 5 done (pull request #10 has Copilot's review and your comment).

## Goal

Turn pull request **#10** from **red** to **green** and resolve **every review comment**, using the Copilot app —
without opening an editor yourself.

## Steps

### Part A: fix the failing CI (10 min)

1. 🧭 Open pull request **#10** in the app:

    [Open pull request #10 in the app](#){ data-launch="pull" data-repo="api" data-number="10" .md-button .md-button--primary }

2. 🧭 Find the failing `build-and-test` check and click **Fix failing checks** (the Copilot button next to the check).
3. 👀 **You should see** a new session start on the pull request's branch. It reads the CI log, finds the two failing
   tests and edits the code.
4. 🧭 When it finishes, open **Files changed** and answer these two questions:

    | Question | Good answer |
    |---|---|
    | Did the fix change **`tests/boardingPassResend.test.ts`**? | **No.** The tests describe the right behaviour (202 + `BOARDING`). Fix the **code**. |
    | Which lines of `src/routes/operations.ts` changed? | The status code is now `202` and the kind is `BOARDING`. |

    > [!WARNING]
    > A common mistake: the agent "fixes" red CI by **editing the tests** to match the buggy code. If it did that, go to **Part C**.

### Part B: address the review comments (10 min)

5. 🧭 Scroll to Copilot's review comments (and your own). On **each Copilot comment** click **Fix** (the Copilot action
   on the comment).
6. 👀 **You should see** Copilot work on the comment and push a commit. Expected fixes:

    | Comment about | Expected change |
    |---|---|
    | Personal data in the log | The log message no longer contains the name or PNR; only structured, non-personal fields (like the flight number) remain |
    | Unvalidated `:pnr` | The route uses `parseParams(pnrParam, req)` like `GET /bookings/:pnr` |
    | Missing docs | `docs/openapi.yaml` and the README table document the new endpoint |

7. 🧭 For your own rate-limiting comment, **reply** instead of fixing:

    ```text
    Agreed, tracked for later. Not part of this pull request.
    ```

8. 🧭 Click **Resolve conversation** on each thread that is now fixed.

### Part C: the one-prompt alternative or fallback (5 min)

9. 🧭 If Part A changed the tests, or comments remain unaddressed, open a **New** session on pull request #10's branch
   (in the app, from the pull request choose **Open in a session**, or start a session on the repo and say "work on
   pull request #10"), and send:

    ```text
    Fix the failing CI checks and address every review comment on this pull request. Keep the tests as they are: the endpoint must answer 202 and queue a BOARDING notification. Fix the code, not the tests. Push to the same branch, and reply on each review comment with what you changed.
    ```

### Part D: prove it is fixed (5 min)

10. 🧭 Wait for CI. 👀 **You should see** `build-and-test` turn **green**.
11. 🧭 In your terminal:

    ```text
    cd workshop-flight-ops-api
    git fetch origin
    gh pr checkout 10
    git pull
    npm ci
    npm test
    ```

12. 👀 **You should see** every test pass, including the 5 in `tests/boardingPassResend.test.ts`.
13. 🧭 Check that the tests were **not weakened**:

    ```text
    git diff main -- tests/boardingPassResend.test.ts
    ```

    👀 **You should see** the file as the original author wrote it, still expecting `202` and `BOARDING` (extra tests are fine).
14. 🧭 Check the behaviour for real. Start the API in this terminal with `npm run dev`; in a **second terminal**
    (Windows PowerShell: `curl.exe`):

    ```text
    curl -s -H "x-api-key: dev-ops-key" http://localhost:3000/api/flights/AI-503/passengers
    ```

    Copy one `"pnr"` value from the output (six letters/digits), then:

    ```text
    curl -i -X POST -H "x-api-key: dev-ops-key" http://localhost:3000/api/bookings/PASTE-A-PNR-HERE/boarding-pass/resend
    curl -i -X POST -H "x-api-key: dev-ops-key" http://localhost:3000/api/bookings/abc/boarding-pass/resend
    ```

15. 👀 **You should see** `HTTP/1.1 202 Accepted` with `{"data":{"queued":2}}` (a small number) for the real PNR, and
    `HTTP/1.1 400` with `VALIDATION_ERROR` for `abc`. Stop the server with **Ctrl+C**.

## ✅ Checkpoint

- [ ] Pull request #10: `build-and-test` is **green**.
- [ ] All Copilot review conversations are **resolved** (and you replied to your own).
- [ ] `git diff main -- tests/boardingPassResend.test.ts` shows no weakened expectations.
- [ ] The real PNR returned `202`, and `abc` returned `400`.
- [ ] The server logs contain no passenger names or PNRs (look at the terminal where `npm run dev` ran).

## If something goes wrong

| Problem | Fix |
|---|---|
| No **Fix failing checks** button | The checks may still be running — wait for the red ✗, then reload. Or use Part C. |
| No **Fix** button on a comment | Use Part C, which addresses all comments in one go. |
| The fix changed the tests | Use Part C (`Fix the code, not the tests`). |
| CI is red with a **different** failure | Click **Fix failing checks** again; Copilot reads the new log. |
| `git pull` says "diverged" | Run `git reset --hard origin/<branch>` only if you have no local changes; the branch name is shown by `gh pr checkout 10`. |
| The branch was force-pushed and `git pull` fails | `git fetch origin && git reset --hard @{u}` |

## What you learned

- The app can fix **CI failures** and **review comments** straight from the pull request — one click each.
- **Always read the diff**: "green" is only good if the tests still describe the right behaviour.
- A precise instruction (`fix the code, not the tests`) prevents the most common agent shortcut.
