#!/usr/bin/env node
// Consistency checks for the workshop repository. Run: npm run check
//  1. every prompt in docs/assets/workshop.config.json appears verbatim in the docs
//  2. seeds are well formed and the counts the docs promise still hold
//  3. every seeded pull request patch and every reference solution applies to its snapshot
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, loadConfig, parseFrontMatter, run } from './lib.mjs';

const problems = [];
const fail = (message) => problems.push(message);
const config = loadConfig();

// 1. prompts appear in the docs
const docs = readdirSync(join(ROOT, 'docs'))
  .filter((f) => f.endsWith('.md'))
  .map((f) => readFileSync(join(ROOT, 'docs', f), 'utf8'))
  .join('\n');
for (const [name, text] of Object.entries(config.prompts)) {
  if (!docs.includes(text)) fail(`Prompt "${name}" from workshop.config.json is not in the docs verbatim.`);
}

// 2. seeds
const EXPECTED = { api: { issues: 9, prs: 2 }, web: { issues: 7, prs: 0 } };
for (const key of Object.keys(config.repos)) {
  const issuesDir = join(ROOT, 'seeds', key, 'issues');
  const issues = existsSync(issuesDir) ? readdirSync(issuesDir).filter((f) => f.endsWith('.md')) : [];
  if (issues.length !== EXPECTED[key].issues) fail(`${key}: expected ${EXPECTED[key].issues} issues, found ${issues.length}.`);
  for (const file of issues) {
    const { meta, body } = parseFrontMatter(readFileSync(join(issuesDir, file), 'utf8'));
    if (!meta.title) fail(`${key}/${file}: missing title`);
    if (!meta.labels) fail(`${key}/${file}: missing labels`);
    if (body.trim().length < 50) fail(`${key}/${file}: body is too short`);
  }
  const prsDir = join(ROOT, 'seeds', key, 'prs');
  const prs = existsSync(prsDir) ? readdirSync(prsDir) : [];
  if (prs.length !== EXPECTED[key].prs) fail(`${key}: expected ${EXPECTED[key].prs} pull requests, found ${prs.length}.`);
}

// 3. patches apply
function applyChecks(key, steps) {
  const work = mkdtempSync(join(tmpdir(), `check-${key}-`));
  try {
    cpSync(join(ROOT, config.repos[key].source), work, { recursive: true });
    for (const { patch, label, keep } of steps) {
      const flags = keep ? ['apply', '--whitespace=nowarn'] : ['apply', '--check', '--whitespace=nowarn'];
      const result = run('git', [...flags, patch], { cwd: work });
      if (result.status !== 0) fail(`${label} does not apply to ${key}: ${result.stderr.trim().split('\n')[0]}`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const seedPr = (key, dir) => join(ROOT, 'seeds', key, 'prs', dir, 'change.patch');
const solution = (file) => join(ROOT, 'solutions', file);

applyChecks('api', [{ patch: seedPr('api', '01-boarding-pass-resend'), label: 'PR #10 patch', keep: true }, { patch: solution('api-pr10-boarding-pass-fix.patch'), label: 'PR #10 fix patch' }]);
applyChecks('api', [{ patch: seedPr('api', '02-version-endpoint'), label: 'PR #11 patch' }]);
for (const file of readdirSync(join(ROOT, 'solutions')).filter((f) => /^api-0\d\d-.*\.patch$/.test(f))) {
  applyChecks('api', [{ patch: solution(file), label: `solutions/${file}` }]);
}
for (const file of readdirSync(join(ROOT, 'solutions')).filter((f) => /^web-0\d\d-.*\.patch$/.test(f))) {
  applyChecks('web', [{ patch: solution(file), label: `solutions/${file}` }]);
}

if (problems.length) {
  console.error(`✗ ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.log('✓ prompts match the docs, seeds are well formed, patches apply');
