// Shared helpers for the workshop CLI. Zero dependencies; Node 20+.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Run a command without a shell. Returns { status, stdout, stderr }. */
export function run(command, args, { cwd, env, input } = {}) {
  const result = spawnSync(command, args, {
    cwd,
    input,
    env: { ...process.env, ...env },
    encoding: 'utf8',
    shell: false,
  });
  if (result.error) {
    return { status: 127, stdout: '', stderr: String(result.error.message) };
  }
  return { status: result.status ?? 1, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

/** Like run(), but throws with a readable message when the command fails. */
export function must(command, args, options) {
  const result = run(command, args, options);
  if (result.status !== 0) {
    const printable = [command, ...args].join(' ');
    throw new Error(`Command failed (${result.status}): ${printable}\n${result.stderr || result.stdout}`.trim());
  }
  return result.stdout.trim();
}

/** Minimal front-matter parser: `---\nkey: value\n---\nbody`. */
export function parseFrontMatter(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: normalized };
  const meta = {};
  for (const line of match[1].split('\n')) {
    const separator = line.indexOf(':');
    if (separator === -1) continue;
    meta[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
  }
  return { meta, body: match[2] };
}

// ---------------------------------------------------------------------------
// Deep links: https://docs.github.com/en/copilot/how-tos/github-copilot-app/open-with-deep-links
// ---------------------------------------------------------------------------

const enc = encodeURIComponent;

/** Build a ghapp:// link. `params` is an array of [key, value] so keys can repeat. */
export function appLink(path, params = []) {
  const query = params.map(([key, value]) => `${enc(key)}=${enc(value)}`).join('&');
  return `ghapp://${path}${query ? `?${query}` : ''}`;
}

/** Wrap a ghapp:// link in the hosted launcher so it works from a browser or markdown. */
export function launcherUrl(link) {
  return `https://github.com/copilot/app/launch?open=${enc(link)}`;
}

export const sessionLink = ({ repo, mode, prompt }) =>
  appLink('session/new', [['repo', repo], ['mode', mode], ['prompt', prompt]]);

export const projectLink = ({ name, repos, prompt }) =>
  appLink('project/new', [['name', name], ...repos.map((repo) => ['repo', repo]), ...(prompt ? [['prompt', prompt]] : [])]);

export const automationLink = ({ name, trigger, time, prompt }) =>
  appLink('automations/new', [['name', name], ['trigger', trigger], ['time', time], ['prompt', prompt]]);

export const repoLink = (repo) => appLink(`github.com/${repo}`);
export const pullLink = (repo, number) => appLink(`github.com/${repo}/pull/${number}`);

// ---------------------------------------------------------------------------
// Shared configuration: docs/assets/workshop.config.json is the single source of truth for
// repo names, prompts and automations. The CLI, the Pages site and the docs check all read it.
// ---------------------------------------------------------------------------

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function loadConfig() {
  return JSON.parse(readFileSync(join(ROOT, 'docs/assets/workshop.config.json'), 'utf8'));
}
