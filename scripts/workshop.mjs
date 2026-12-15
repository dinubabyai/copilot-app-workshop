#!/usr/bin/env node
// Copilot app workshop CLI. Zero dependencies, Node 20+, needs `git` and the GitHub CLI (`gh`).
//
//   node scripts/workshop.mjs preflight   check your machine and account
//   node scripts/workshop.mjs bootstrap   create your private practice repos
//   node scripts/workshop.mjs status      show what exists in your repos
//   node scripts/workshop.mjs links       print your launchpad (one-click links into the app)
//   node scripts/workshop.mjs teardown    delete the practice repos
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import readline from 'node:readline/promises';
import {
  ROOT,
  automationLink,
  launcherUrl,
  loadConfig,
  parseFrontMatter,
  projectLink,
  pullLink,
  repoLink,
  run,
  sessionLink,
} from './lib.mjs';

const HOME = process.env.WORKSHOP_HOME ?? join(ROOT, '.workshop');
const STATE_FILE = join(HOME, 'state.json');
const LAUNCHPAD_FILE = join(HOME, 'launchpad.md');
// Test hook: push to local bare repos instead of GitHub.
const REMOTE_BASE = process.env.WORKSHOP_REMOTE_BASE;

const LABEL_COLORS = {
  api: '1d76db',
  web: '5319e7',
  brd: '0052cc',
  bug: 'd73a4a',
  enhancement: 'a2eeef',
  'priority: high': 'b60205',
  'priority: medium': 'fbca04',
  'priority: low': 'c2e0c6',
  'passenger-experience': 'f9d0c4',
  accessibility: '006b75',
  data: '0e8a16',
  'flaky-test': 'e99695',
  mobile: 'bfdadc',
  workshop: 'ededed',
};

// ---------------------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const [command = 'help', ...rest] = argv;
  const flags = {};
  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (!arg.startsWith('--')) throw new Error(`Unexpected argument "${arg}". Run "node scripts/workshop.mjs help".`);
    const key = arg.slice(2);
    const next = rest[i + 1];
    if (next === undefined || next.startsWith('--')) flags[key] = true;
    else {
      flags[key] = next;
      i += 1;
    }
  }
  return { command, flags };
}

const log = (message = '') => console.log(message);
const step = (message) => console.log(`\n▶ ${message}`);
const ok = (message) => console.log(`  ✓ ${message}`);
const warn = (message) => console.log(`  ! ${message}`);

function ghRunner(host) {
  const env = host === 'github.com' ? {} : { GH_HOST: host };
  const call = (args, options = {}) => run('gh', args, { env, ...options });
  const must = (args, options = {}) => {
    const result = call(args, options);
    if (result.status !== 0) {
      throw new Error(`gh ${args.join(' ')}\n${(result.stderr || result.stdout).trim()}`);
    }
    return result.stdout.trim();
  };
  return { call, must };
}

function settings(flags) {
  const config = loadConfig();
  const prefix = typeof flags.prefix === 'string' ? flags.prefix : config.defaultPrefix;
  const host = typeof flags.host === 'string' ? flags.host : 'github.com';
  const visibility = typeof flags.visibility === 'string' ? flags.visibility : 'private';
  if (!['private', 'internal', 'public'].includes(visibility)) {
    throw new Error('--visibility must be private, internal or public');
  }
  return { config, prefix, host, visibility, owner: typeof flags.owner === 'string' ? flags.owner : undefined };
}

function listSeeds(key) {
  const issuesDir = join(ROOT, 'seeds', key, 'issues');
  const prsDir = join(ROOT, 'seeds', key, 'prs');
  const issues = existsSync(issuesDir)
    ? readdirSync(issuesDir)
        .filter((f) => f.endsWith('.md'))
        .sort()
        .map((file) => {
          const { meta, body } = parseFrontMatter(readFileSync(join(issuesDir, file), 'utf8'));
          return { id: file.replace(/\.md$/, ''), title: meta.title.replace(/^"|"$/g, ''), labels: splitLabels(meta.labels), body };
        })
    : [];
  const prs = existsSync(prsDir)
    ? readdirSync(prsDir)
        .filter((d) => existsSync(join(prsDir, d, 'pr.md')))
        .sort()
        .map((dir) => {
          const { meta, body } = parseFrontMatter(readFileSync(join(prsDir, dir, 'pr.md'), 'utf8'));
          return {
            id: dir,
            title: meta.title.replace(/^"|"$/g, ''),
            branch: meta.branch,
            commit: (meta.commit ?? meta.title).replace(/^"|"$/g, ''),
            labels: splitLabels(meta.labels),
            body,
            patch: join(prsDir, dir, 'change.patch'),
          };
        })
    : [];
  return { issues, prs };
}

const splitLabels = (text = '') =>
  text
    .split(',')
    .map((l) => l.trim())
    .filter(Boolean);

function repoNames(cfg, owner) {
  return Object.fromEntries(
    Object.entries(cfg.config.repos).map(([key, repo]) => [
      key,
      { key, ...repo, name: `${cfg.prefix}${repo.name}`, full: `${owner}/${cfg.prefix}${repo.name}` },
    ]),
  );
}

function readState() {
  if (!existsSync(STATE_FILE)) {
    throw new Error('No workshop state found. Run "node scripts/workshop.mjs bootstrap" first.');
  }
  return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
}

function writeState(state) {
  mkdirSync(HOME, { recursive: true });
  writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`);
}

// ---------------------------------------------------------------------------
// preflight
// ---------------------------------------------------------------------------

function preflight(cfg) {
  const { call } = ghRunner(cfg.host);
  const checks = [];
  const add = (name, pass, detail, fix) => checks.push({ name, pass, detail, fix });
  let owner = cfg.owner;

  const major = Number(process.versions.node.split('.')[0]);
  add('Node.js 20 or newer', major >= 20, `found ${process.versions.node}`, 'Install Node 22 from https://nodejs.org');
  add('git installed', run('git', ['--version']).status === 0, 'git --version', 'Install git from https://git-scm.com');

  const ghVersion = call(['--version']);
  add('GitHub CLI (gh) installed', ghVersion.status === 0, ghVersion.stdout.split('\n')[0] || 'not found', 'Install from https://cli.github.com');
  if (ghVersion.status !== 0) return { checks, owner };

  const auth = call(['auth', 'status', '--hostname', cfg.host]);
  const authText = `${auth.stdout}\n${auth.stderr}`;
  add(`Signed in to ${cfg.host}`, auth.status === 0, auth.status === 0 ? 'gh auth status' : 'not signed in', `gh auth login --hostname ${cfg.host} --scopes repo,workflow`);
  if (auth.status !== 0) return { checks, owner };

  const scopesLine = authText.split('\n').find((l) => l.includes('Token scopes'));
  if (scopesLine) {
    const has = (scope) => new RegExp(`['"\\s,]${scope}['"\\s,]`).test(`${scopesLine} `);
    add('Token has the "repo" scope', has('repo'), scopesLine.trim(), `gh auth refresh --hostname ${cfg.host} --scopes repo,workflow`);
    add('Token has the "workflow" scope (needed to push CI files)', has('workflow'), scopesLine.trim(), `gh auth refresh --hostname ${cfg.host} --scopes repo,workflow`);
  } else {
    add('Token scopes', true, 'fine-grained or app token: scopes cannot be listed, continuing', '');
  }

  if (!owner) {
    const me = call(['api', 'user', '--jq', '.login']);
    owner = me.status === 0 ? me.stdout.trim() : undefined;
  }
  add('Owner for the new repositories', Boolean(owner), owner ? `${owner}` : 'could not determine your username', 'Pass --owner <your-user-or-org>');

  if (owner) {
    const exists = call(['api', `users/${owner}`, '--silent']);
    add(`"${owner}" exists on ${cfg.host}`, exists.status === 0, '', 'Check the spelling of --owner');
    for (const repo of Object.values(repoNames(cfg, owner))) {
      const found = call(['api', `repos/${repo.full}`, '--silent']);
      add(`${repo.full} is free`, found.status !== 0, found.status === 0 ? 'already exists' : 'not taken', 'Use another name with --prefix <something>- or run "teardown" if it is an old workshop repo');
    }
  }
  return { checks, owner };
}

function printChecks(checks) {
  for (const check of checks) {
    log(`  ${check.pass ? '✓' : '✗'} ${check.name}${check.detail && !check.pass ? ` — ${check.detail}` : ''}`);
    if (!check.pass && check.fix) log(`      fix: ${check.fix}`);
  }
  const failed = checks.filter((c) => !c.pass);
  log(failed.length ? `\n${failed.length} check(s) failed.` : '\nAll checks passed.');
  return failed.length === 0;
}

// ---------------------------------------------------------------------------
// bootstrap
// ---------------------------------------------------------------------------

function gitIdentity(owner, host) {
  const read = (key) => run('git', ['config', '--get', key]).stdout.trim();
  const name = read('user.name') || owner;
  const email = read('user.email') || `${owner}@users.noreply.${host}`;
  return { GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email };
}

function gitRunner(cwd, env) {
  const base = ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential'];
  return (args) => {
    const result = run('git', [...base, ...args], { cwd, env });
    if (result.status !== 0) throw new Error(`git ${args.join(' ')}\n${(result.stderr || result.stdout).trim()}`);
    return result.stdout.trim();
  };
}

function numberFromUrl(url, kind) {
  const match = url.match(new RegExp(`/${kind}/(\\d+)\\s*$`));
  if (!match) throw new Error(`Could not read the ${kind} number from: ${url}`);
  return Number(match[1]);
}

function rulesetPayload() {
  return {
    name: 'Workshop: main needs a pull request and green CI',
    target: 'branch',
    enforcement: 'active',
    conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } },
    rules: [
      {
        type: 'pull_request',
        parameters: {
          required_approving_review_count: 0,
          dismiss_stale_reviews_on_push: false,
          require_code_owner_review: false,
          require_last_push_approval: false,
          required_review_thread_resolution: false,
        },
      },
      {
        type: 'required_status_checks',
        parameters: {
          strict_required_status_checks_policy: false,
          required_status_checks: [{ context: 'build-and-test' }],
        },
      },
    ],
  };
}

function bootstrapRepo({ repo, cfg, gh, seeds, state, visibility, owner }) {
  const identity = gitIdentity(owner, cfg.host);
  const work = mkdtempSync(join(tmpdir(), `workshop-${repo.key}-`));
  const git = gitRunner(work, identity);
  const entry = { name: repo.name, full: repo.full, url: `https://${cfg.host}/${repo.full}`, issues: {}, prs: {}, warnings: [] };
  state.repos[repo.key] = entry;
  writeState(state);

  step(`${repo.full}: create the repository (${visibility})`);
  gh.must(['repo', 'create', repo.full, `--${visibility}`, '--description', repo.description]);
  ok(entry.url);

  step(`${repo.full}: push the starting code`);
  cpSync(join(ROOT, repo.source), work, { recursive: true });
  const overlay = join(ROOT, 'seeds', 'overlay');
  if (existsSync(overlay)) cpSync(overlay, work, { recursive: true });
  git(['init', '-q', '-b', 'main']);
  git(['add', '-A']);
  git(['commit', '-q', '-m', `Initial commit: ${repo.name} (workshop starting point)`]);
  const remote = REMOTE_BASE ? `${REMOTE_BASE}/${repo.name}.git` : `${entry.url}.git`;
  git(['remote', 'add', 'origin', remote]);
  git(['push', '-q', '-u', 'origin', 'main']);
  ok('main pushed');

  step(`${repo.full}: repository settings (auto-merge on, delete branch after merge)`);
  gh.must([
    'api', '-X', 'PATCH', `repos/${repo.full}`,
    '-F', 'allow_auto_merge=true', '-F', 'delete_branch_on_merge=true',
    '-F', 'allow_squash_merge=true', '-F', 'allow_merge_commit=true', '-F', 'allow_rebase_merge=true',
    '--silent',
  ]);
  ok('auto-merge enabled');

  step(`${repo.full}: labels`);
  const labels = new Set(['workshop']);
  for (const item of [...seeds.issues, ...seeds.prs]) item.labels.forEach((l) => labels.add(l));
  for (const label of labels) {
    gh.must(['label', 'create', label, '--repo', repo.full, '--color', LABEL_COLORS[label] ?? 'ededed', '--force']);
  }
  ok(`${labels.size} labels`);

  step(`${repo.full}: ${seeds.issues.length} issues`);
  seeds.issues.forEach((issue, index) => {
    const bodyFile = join(work, `.issue-${index}.md`);
    writeFileSync(bodyFile, issue.body);
    const args = ['issue', 'create', '--repo', repo.full, '--title', issue.title, '--body-file', bodyFile];
    for (const label of [...issue.labels, 'workshop']) args.push('--label', label);
    const url = gh.must(args);
    const number = numberFromUrl(url, 'issues');
    rmSync(bodyFile);
    if (number !== index + 1) {
      throw new Error(`Expected "${issue.title}" to become issue #${index + 1} but GitHub numbered it #${number}. The guide refers to fixed numbers, so stop here and run "teardown".`);
    }
    entry.issues[issue.id] = number;
    ok(`#${number} ${issue.title}`);
  });
  writeState(state);

  step(`${repo.full}: ${seeds.prs.length} pull requests`);
  seeds.prs.forEach((pr, index) => {
    const expected = seeds.issues.length + index + 1;
    git(['checkout', '-q', '-b', pr.branch, 'main']);
    git(['apply', '--whitespace=nowarn', pr.patch]);
    git(['add', '-A']);
    git(['commit', '-q', '-m', pr.commit]);
    git(['push', '-q', '-u', 'origin', pr.branch]);
    git(['checkout', '-q', 'main']);
    const bodyFile = join(work, `.pr-${index}.md`);
    writeFileSync(bodyFile, pr.body);
    const args = ['pr', 'create', '--repo', repo.full, '--base', 'main', '--head', pr.branch, '--title', pr.title, '--body-file', bodyFile];
    for (const label of [...pr.labels, 'workshop']) args.push('--label', label);
    const url = gh.must(args);
    const number = numberFromUrl(url, 'pull');
    rmSync(bodyFile);
    if (number !== expected) {
      throw new Error(`Expected "${pr.title}" to become #${expected} but GitHub numbered it #${number}. Run "teardown" and try again.`);
    }
    entry.prs[pr.id] = number;
    ok(`#${number} ${pr.title}`);
  });
  writeState(state);

  step(`${repo.full}: ruleset (pull request + green "build-and-test" required before merging to main)`);
  const created = gh.call(['api', `repos/${repo.full}/rulesets`, '-X', 'POST', '--input', '-', '--silent'], {
    input: JSON.stringify(rulesetPayload()),
  });
  if (created.status === 0) ok('ruleset active');
  else {
    const message = `Could not create the ruleset automatically (${(created.stderr || created.stdout).trim().split('\n')[0]}). Add it by hand: Settings → Rules → Rulesets → New branch ruleset → require a pull request and the status check "build-and-test". Module 7 explains why.`;
    entry.warnings.push(message);
    warn(message);
  }
  rmSync(work, { recursive: true, force: true });
}

function launchpad(state, config) {
  const { api, web } = state.repos;
  const P = config.prompts;
  const open = (label, link) => `- [${label}](${launcherUrl(link)})`;
  const lines = [
    '# Your workshop launchpad',
    '',
    `Owner: **${state.owner}** · Host: ${state.host} · Prefix: \`${state.prefix}\``,
    '',
    'Each link opens the **GitHub Copilot app** (install it first, module 1). If your browser asks, allow it to open the app.',
    '',
    '## Repositories',
    `- API: ${api.url}`,
    `- Web: ${web.url}`,
    open('Open the API repo in the app', repoLink(api.full)),
    open('Open the web repo in the app', repoLink(web.full)),
    '',
    '## Module 3 — Fusion',
    open('New Plan-mode session on the API repo with the BRD #1 prompt', sessionLink({ repo: api.full, mode: 'plan', prompt: P.fusionPlan })),
    '',
    '## Module 4 — Cloud agent',
    open('New session on the API repo with the BRD #2 prompt (then switch Environment to Cloud)', sessionLink({ repo: api.full, mode: 'autopilot', prompt: P.cloudHandover })),
    `- BRD #2 issue: ${api.url}/issues/2`,
    `- On-time bug issue: ${api.url}/issues/3`,
    `- Mobile overlap bug issue (web): ${web.url}/issues/2`,
    '',
    '## Modules 5-7 — Review, fix, merge',
    open(`Open API pull request #${api.prs['01-boarding-pass-resend']} (boarding pass)`, pullLink(api.full, api.prs['01-boarding-pass-resend'])),
    open(`Open API pull request #${api.prs['02-version-endpoint']} (version endpoint)`, pullLink(api.full, api.prs['02-version-endpoint'])),
    '',
    '## Module 8 — Automations',
    open('New local automation: Morning ops digest', automationLink({ name: config.automations.localDigest.name, trigger: config.automations.localDigest.trigger, time: config.automations.localDigest.time, prompt: P.localDigest })),
    '',
    '## Module 9 — Projects',
    open('New project: Delay reasons (API + web) — then add the Library file and paste the project prompt (module 9)', projectLink({ name: 'Delay reasons', repos: [api.full, web.full] })),
    '',
  ];
  return lines.join('\n');
}

async function confirm(question, yes) {
  if (yes) return true;
  if (!process.stdin.isTTY) throw new Error('This needs confirmation. Re-run with --yes to skip the question.');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`${question} [y/N] `)).trim().toLowerCase();
  rl.close();
  return answer === 'y' || answer === 'yes';
}

async function bootstrap(flags) {
  const cfg = settings(flags);
  step('Preflight');
  const { checks, owner } = preflight(cfg);
  const passed = printChecks(checks);
  if (!passed && !flags['dry-run']) {
    throw new Error('Fix the failed checks above, then run this command again.');
  }
  if (!owner) throw new Error('Could not determine the owner. Pass --owner <your-user-or-org>.');

  const repos = repoNames({ ...cfg }, owner);
  const seedsByRepo = Object.fromEntries(Object.keys(repos).map((key) => [key, listSeeds(key)]));

  log('\nThis will create:');
  for (const repo of Object.values(repos)) {
    const seeds = seedsByRepo[repo.key];
    log(`  • ${repo.full} (${cfg.visibility}) — ${seeds.issues.length} issues, ${seeds.prs.length} pull requests`);
  }
  if (flags['dry-run']) {
    log('\nDry run: nothing was created.');
    return;
  }
  if (existsSync(STATE_FILE)) {
    throw new Error(`${STATE_FILE} already exists from an earlier run. Run "node scripts/workshop.mjs teardown" first (or delete the .workshop folder if you already removed the repos).`);
  }
  if (!(await confirm('Create these repositories now?', flags.yes))) {
    log('Cancelled.');
    return;
  }

  const gh = ghRunner(cfg.host);
  const state = { owner, host: cfg.host, prefix: cfg.prefix, visibility: cfg.visibility, createdAt: new Date().toISOString(), repos: {} };
  try {
    for (const repo of Object.values(repos)) {
      bootstrapRepo({ repo, cfg, gh, seeds: seedsByRepo[repo.key], state, visibility: cfg.visibility, owner });
    }
  } catch (error) {
    console.error(`\n✗ Bootstrap stopped: ${error.message}`);
    console.error('\nWhat was created so far is recorded in .workshop/state.json. Run "node scripts/workshop.mjs teardown" to remove it, fix the problem, and start again.');
    process.exitCode = 1;
    return;
  }
  writeState(state);
  mkdirSync(HOME, { recursive: true });
  writeFileSync(LAUNCHPAD_FILE, launchpad(state, cfg.config));
  log('\n✅ Done. Your practice repositories are ready:');
  for (const repoEntry of Object.values(state.repos)) log(`   ${repoEntry.url}`);
  log(`\nYour launchpad with one-click links: ${LAUNCHPAD_FILE}`);
  log('Print it any time with: node scripts/workshop.mjs links');
  for (const repoEntry of Object.values(state.repos)) for (const message of repoEntry.warnings) log(`\n! ${repoEntry.full}: ${message}`);
}

// ---------------------------------------------------------------------------
// status, links, teardown
// ---------------------------------------------------------------------------

function status() {
  const state = readState();
  const { call } = ghRunner(state.host);
  for (const repo of Object.values(state.repos)) {
    log(`\n${repo.full}  ${repo.url}`);
    const prs = call(['pr', 'list', '--repo', repo.full, '--state', 'all', '--json', 'number,title,state', '--limit', '50']);
    const issues = call(['issue', 'list', '--repo', repo.full, '--state', 'all', '--json', 'number,title,state', '--limit', '100']);
    if (prs.status !== 0 || issues.status !== 0) {
      warn(`could not read ${repo.full}: ${(prs.stderr || issues.stderr).trim()}`);
      continue;
    }
    for (const pr of JSON.parse(prs.stdout)) log(`  PR #${pr.number} [${pr.state}] ${pr.title}`);
    for (const issue of JSON.parse(issues.stdout)) log(`  issue #${issue.number} [${issue.state}] ${issue.title}`);
  }
}

function links() {
  const state = readState();
  log(launchpad(state, loadConfig()));
}

async function teardown(flags) {
  const state = readState();
  const names = Object.values(state.repos).map((r) => r.full);
  log('This will PERMANENTLY DELETE:');
  names.forEach((n) => log(`  • ${n}`));
  if (!(await confirm('Delete these repositories?', flags.yes))) {
    log('Cancelled.');
    return;
  }
  const { call } = ghRunner(state.host);
  let failed = false;
  for (const full of names) {
    const result = call(['repo', 'delete', full, '--yes']);
    if (result.status === 0) ok(`deleted ${full}`);
    else {
      if (/Not Found|Could not resolve/i.test(result.stderr)) {
        ok(`${full} was already gone`);
        continue;
      }
      failed = true;
      warn(`could not delete ${full}: ${(result.stderr || result.stdout).trim()}`);
      if (/delete_repo/.test(result.stderr)) log(`    run: gh auth refresh --hostname ${state.host} --scopes delete_repo   then try again`);
    }
  }
  if (!failed) {
    rmSync(HOME, { recursive: true, force: true });
    log('\nDone. Also delete your Copilot app project and pause any automations (see "Clean up" in the guide).');
  }
}

// ---------------------------------------------------------------------------

const HELP = `Copilot app workshop CLI

  node scripts/workshop.mjs preflight [--owner X] [--prefix P] [--host H]
  node scripts/workshop.mjs bootstrap [--owner X] [--prefix P] [--visibility private|internal|public] [--host H] [--dry-run] [--yes]
  node scripts/workshop.mjs status
  node scripts/workshop.mjs links
  node scripts/workshop.mjs teardown [--yes]

Defaults: owner = your GitHub username, prefix = "workshop-", visibility = private, host = github.com
For GitHub Enterprise Cloud with data residency use --host <your-subdomain>.ghe.com`;

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  switch (command) {
    case 'preflight': {
      const { checks } = preflight(settings(flags));
      if (!printChecks(checks)) process.exitCode = 1;
      break;
    }
    case 'bootstrap':
      await bootstrap(flags);
      break;
    case 'status':
      status();
      break;
    case 'links':
      links();
      break;
    case 'teardown':
      await teardown(flags);
      break;
    default:
      log(HELP);
  }
}

main().catch((error) => {
  console.error(`\n✗ ${error.message}`);
  process.exit(1);
});
