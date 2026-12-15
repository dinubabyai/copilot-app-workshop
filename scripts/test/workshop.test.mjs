import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { run } from '../lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, '..', 'workshop.mjs');

describe('workshop CLI against a fake gh and local bare remotes', () => {
  let sandbox;
  let env;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'workshop-test-'));
    const bin = join(sandbox, 'bin');
    const remotes = join(sandbox, 'remotes');
    mkdirSync(bin);
    mkdirSync(remotes);
    mkdirSync(join(sandbox, 'fake'));
    writeFileSync(join(bin, 'gh'), `#!/bin/sh\nexec node "${join(here, 'fake-gh.cjs')}" "$@"\n`);
    chmodSync(join(bin, 'gh'), 0o755);
    env = {
      PATH: `${bin}:${process.env.PATH}`,
      WORKSHOP_HOME: join(sandbox, 'home'),
      WORKSHOP_REMOTE_BASE: remotes,
      FAKE_GH_DIR: join(sandbox, 'fake'),
    };
  });

  after(() => rmSync(sandbox, { recursive: true, force: true }));

  const cliRun = (...args) => run('node', [cli, ...args], { env });
  const bare = (name) => join(sandbox, 'remotes', `${name}.git`);
  const gitIn = (name, ...args) => run('git', ['--git-dir', bare(name), ...args]).stdout.trim();

  it('preflight passes', () => {
    const result = cliRun('preflight');
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /All checks passed/);
  });

  it('dry run creates nothing', () => {
    const result = cliRun('bootstrap', '--dry-run');
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /tester\/workshop-flight-ops-api/);
    assert.equal(existsSync(bare('workshop-flight-ops-api')), false);
  });

  it('bootstrap creates both repos with fixed issue and pull request numbers', () => {
    const result = cliRun('bootstrap', '--yes');
    assert.equal(result.status, 0, result.stdout + result.stderr);

    const state = JSON.parse(readFileSync(join(env.WORKSHOP_HOME, 'state.json'), 'utf8'));
    assert.equal(state.repos.api.issues['01-brd-gate-options'], 1);
    assert.equal(state.repos.api.issues['04-brd-delay-reason'], 4);
    assert.equal(state.repos.api.prs['01-boarding-pass-resend'], 10);
    assert.equal(state.repos.api.prs['02-version-endpoint'], 11);
    assert.equal(state.repos.web.issues['01-brd-delay-reason-card'], 1);
    assert.equal(state.repos.web.issues['02-bug-mobile-overlap'], 2);

    const files = gitIn('workshop-flight-ops-api', 'ls-tree', '-r', '--name-only', 'main');
    assert.match(files, /\.github\/workflows\/ci\.yml/);
    assert.match(files, /\.github\/workflows\/copilot-setup-steps\.yml/);
    assert.match(files, /\.gitattributes/);
    assert.doesNotMatch(files, /node_modules/);

    const branches = gitIn('workshop-flight-ops-api', 'branch', '--list');
    assert.match(branches, /feature\/boarding-pass-resend/);
    assert.match(branches, /feature\/version-endpoint/);
    assert.match(gitIn('workshop-flight-ops-api', 'show', 'feature/boarding-pass-resend:tests/boardingPassResend.test.ts'), /boarding-pass\/resend/);

    const calls = readFileSync(join(env.FAKE_GH_DIR, 'calls.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    const rulesets = calls.filter((c) => c.ruleset);
    assert.equal(rulesets.length, 2);
    assert.equal(rulesets[0].ruleset.rules[1].parameters.required_status_checks[0].context, 'build-and-test');

    const launchpad = readFileSync(join(env.WORKSHOP_HOME, 'launchpad.md'), 'utf8');
    assert.match(launchpad, /github\.com\/copilot\/app\/launch\?open=ghapp%3A%2F%2Fsession%2Fnew/);
    assert.match(launchpad, /project%2Fnew/);
  });

  it('refuses to bootstrap twice', () => {
    const result = cliRun('bootstrap', '--yes');
    assert.notEqual(result.status, 0);
  });

  it('teardown removes the repos and the state', () => {
    const result = cliRun('teardown', '--yes');
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.equal(existsSync(bare('workshop-flight-ops-api')), false);
    assert.equal(existsSync(join(env.WORKSHOP_HOME, 'state.json')), false);
  });
});
