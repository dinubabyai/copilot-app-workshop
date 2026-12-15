// A tiny fake of the GitHub CLI used only by workshop.test.mjs. It records what the workshop CLI asks
// for and creates local bare git repositories instead of GitHub repositories.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const dir = process.env.FAKE_GH_DIR;
const base = process.env.WORKSHOP_REMOTE_BASE;
const args = process.argv.slice(2);
const countersFile = path.join(dir, 'counters.json');
const callsFile = path.join(dir, 'calls.jsonl');

const counters = fs.existsSync(countersFile) ? JSON.parse(fs.readFileSync(countersFile, 'utf8')) : {};
const save = () => fs.writeFileSync(countersFile, JSON.stringify(counters));
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};
const record = (extra = {}) => fs.appendFileSync(callsFile, `${JSON.stringify({ args, ...extra })}\n`);
const bare = (name) => path.join(base, `${name}.git`);
const [cmd, sub] = args;

function next(repo) {
  counters[repo] = (counters[repo] ?? 0) + 1;
  save();
  return counters[repo];
}

if (cmd === '--version') {
  console.log('gh version 0.0.0-fake');
} else if (cmd === 'auth' && sub === 'status') {
  console.log("  - Token scopes: 'repo', 'workflow'");
} else if (cmd === 'api' && args[1] === 'user') {
  console.log('tester');
} else if (cmd === 'api' && /^users\//.test(args[1])) {
  // owner exists
} else if (cmd === 'api' && /\/rulesets$/.test(args[1])) {
  const input = fs.readFileSync(0, 'utf8');
  record({ ruleset: JSON.parse(input) });
  process.exit(0);
} else if (cmd === 'api' && args.includes('PATCH')) {
  record();
  process.exit(0);
} else if (cmd === 'api' && /^repos\//.test(args[1])) {
  const name = args[1].split('/')[2];
  process.exit(fs.existsSync(bare(name)) ? 0 : 1);
} else if (cmd === 'repo' && sub === 'create') {
  const name = args[2].split('/')[1];
  spawnSync('git', ['init', '--bare', '-q', '-b', 'main', bare(name)]);
  record();
} else if (cmd === 'repo' && sub === 'delete') {
  fs.rmSync(bare(args[2].split('/')[1]), { recursive: true, force: true });
  record();
} else if (cmd === 'label') {
  record();
} else if (cmd === 'issue' && sub === 'create') {
  const repo = flag('--repo');
  const number = next(repo);
  record({ number, title: flag('--title'), labels: args.flatMap((a, i) => (a === '--label' ? [args[i + 1]] : [])) });
  console.log(`https://github.com/${repo}/issues/${number}`);
} else if (cmd === 'pr' && sub === 'create') {
  const repo = flag('--repo');
  const head = flag('--head');
  const check = spawnSync('git', ['--git-dir', bare(repo.split('/')[1]), 'rev-parse', '--verify', head]);
  if (check.status !== 0) {
    console.error(`head branch ${head} was not pushed`);
    process.exit(1);
  }
  const number = next(repo);
  record({ number, title: flag('--title'), head });
  console.log(`https://github.com/${repo}/pull/${number}`);
} else if (cmd === 'pr' || cmd === 'issue') {
  console.log('[]');
} else {
  console.error(`fake gh: unsupported command: ${args.join(' ')}`);
  process.exit(2);
}
