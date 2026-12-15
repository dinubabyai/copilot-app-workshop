#!/usr/bin/env node
// Refresh the vendored sample-app snapshots from local clones of the original repositories.
// The originals are only READ (git archive); nothing is pushed or modified.
//
//   node scripts/sync-snapshots.mjs --api ~/code/flight-ops-api --web ~/code/flight-ops-web
//   node scripts/sync-snapshots.mjs --api ... --web ... --api-ref <sha> --web-ref <sha>
//
// After syncing, re-run the checks: npm run check (seeds and patches are tied to these snapshots).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT, must } from './lib.mjs';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};

const sourcesFile = join(ROOT, 'sample-app', 'sources.json');
const sources = JSON.parse(readFileSync(sourcesFile, 'utf8'));

for (const key of ['api', 'web']) {
  const clone = flag(key);
  if (!clone) {
    console.error(`Missing --${key} <path to a local clone of ${sources[key].repo}>`);
    process.exit(1);
  }
  const ref = flag(`${key}-ref`) ?? sources[key].sha;
  const sha = must('git', ['-C', resolve(clone), 'rev-parse', '--short', `${ref}^{commit}`]);
  const target = join(ROOT, sources[key].path);
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  const archive = join(ROOT, `.snapshot-${key}.tar`);
  must('git', ['-C', resolve(clone), 'archive', '--format=tar', '-o', archive, sha]);
  must('tar', ['-xf', archive, '-C', target]);
  rmSync(archive);
  sources[key].sha = sha;
  console.log(`✓ ${sources[key].repo} @ ${sha} -> ${sources[key].path}`);
}

writeFileSync(sourcesFile, `${JSON.stringify(sources, null, 2)}\n`);
