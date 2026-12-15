# GitHub Copilot app workshop

A self-service, hands-on workshop for the **GitHub Copilot app**. You implement a **business requirements document (BRD) written
as a GitHub issue**, use the **cloud agent**, **review** and **fix** a broken pull request, **merge** it with auto-merge and
Agent Merge, then set up **automations**, a **project** and a **canvas** — on a realistic flight-operations codebase, in **your own
GitHub account** with **your own Copilot licence**.

📖 **Follow the guide on the workshop site** (GitHub Pages): `https://<owner>.github.io/<this-repo>/`
(or read the same pages in [`docs/`](docs/index.md)).

## Quick start

You need Node 20+, git, the [GitHub CLI](https://cli.github.com), a Copilot plan, and the
[GitHub Copilot app](https://github.com/features/ai/github-app).

```bash
git clone <this repository>
cd copilot-app-workshop
gh auth login --scopes repo,workflow
node scripts/workshop.mjs preflight      # checks your machine and account
node scripts/workshop.mjs bootstrap      # creates YOUR two private practice repos
```

Then open the guide and start at **module 2**. When you are done: `node scripts/workshop.mjs teardown`.

## What `bootstrap` creates (in your account, private)

| Repo | From | Contents |
|---|---|---|
| `workshop-flight-ops-api` | [`sample-app/flight-ops-api`](sample-app/flight-ops-api) | TypeScript/Express API, CI, 9 issues (BRDs, bugs, backlog), 2 pull requests (one **red**, one that will **conflict**), a branch rule requiring a pull request and green CI, auto-merge on |
| `workshop-flight-ops-web` | [`sample-app/flight-ops-web`](sample-app/flight-ops-web) | React/Vite departures board, CI with Playwright, 7 issues (a BRD and a bug among them) |

The original `flight-ops-*` repositories are **never touched**: the sample apps are vendored snapshots
(see [`sample-app/sources.json`](sample-app/sources.json)) and `bootstrap` creates brand-new repositories from them.

## The modules

| # | Module | Time |
|---|---|---|
| 0 | [Prerequisites](docs/00-prerequisites.md) | 10 min |
| 1 | [Install the Copilot app](docs/01-install.md) | 10 min |
| 2 | [Create your practice repos](docs/02-setup-repos.md) | 15 min |
| 3 | [Fusion: implement a BRD](docs/03-fusion-brd.md) | 45 min |
| 4 | [Cloud agent](docs/04-cloud-agent.md) | 40 min |
| 5 | [Code review](docs/05-code-review.md) | 25 min |
| 6 | [Fix CI and review comments](docs/06-fix-ci-and-comments.md) | 30 min |
| 7 | [Agent Merge and auto-merge](docs/07-agent-merge.md) | 30 min |
| 8 | [Automations (local and cloud)](docs/08-automations.md) | 30 min |
| 9 | [Projects](docs/09-projects.md) | 45 min |
| 10 | [Build a canvas](docs/10-canvas.md) | 30 min |
| 11 | [Clean up](docs/11-cleanup.md) | 10 min |

Also: [Troubleshooting](docs/troubleshooting.md) · [Cheat sheet](docs/cheatsheet.md) ·
[Enterprise admin checklist](docs/admins.md) · [Facilitator guide](docs/facilitator.md)

## Repository layout

| Path | What |
|---|---|
| `docs/` | The guide (also the source of the Pages site) and `docs/assets/workshop.config.json` (repo names + every prompt) |
| `scripts/workshop.mjs` | The CLI: `preflight`, `bootstrap`, `status`, `links`, `teardown` (zero dependencies) |
| `sample-app/` | Vendored snapshots of the two sample repositories |
| `seeds/` | The issues, pull request patches and CI overlay that `bootstrap` creates |
| `solutions/` | **Answer key** (patches) for facilitators — spoilers! |
| `mkdocs.yml`, `requirements.txt`, `.github/workflows/pages.yml` | The Pages site |

## Publishing this workshop (for the owner)

1. Create the repository and push (choose the owner and visibility you want; see the note on licensing below):

    ```bash
    gh repo create YOUR-ORG/copilot-app-workshop --public --source . --push
    ```

2. Turn on Pages with GitHub Actions as the source, then run the workflow once:

    ```bash
    gh api repos/YOUR-ORG/copilot-app-workshop/pages -X POST -f build_type=workflow
    gh workflow run pages.yml
    ```

    The site appears at `https://YOUR-ORG.github.io/copilot-app-workshop/`.

> [!IMPORTANT]
> `sample-app/` contains **copies of the source of two private repositories** (`sidlabs-platform/flight-ops-api` and
> `-web`). Make this repository **public** only if you are allowed to publish that code. Pages on a private repository needs a
> plan that supports it, and attendees must be able to read the repository (they clone it in module 0).

## Maintaining

```bash
npm test                 # CLI tests against a fake `gh` and local bare git remotes (no network)
npm run check            # prompts == docs, seeds well formed, every patch applies
pip install -r requirements.txt && npm run docs:build   # build the site (strict)
node scripts/sync-snapshots.mjs --api ../flight-ops-api --web ../flight-ops-web   # refresh snapshots
```

The seeded issue numbers (API #1–#9, pull requests #10–#11; web #1–#7) are referenced by the guide; the CLI verifies them while
creating the repositories.

## Licence

MIT for the workshop material (scripts, guide, seeds). The sample applications keep the licence of their original repositories.
