import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { query } from '@anthropic-ai/claude-agent-sdk';
import type { FileEntry, GitAccountResponse, GitFile, GitStatusResponse } from '../shared/api.js';
import { commandExists } from './system.js';

const exec = promisify(execFile);

// Paths from the web app are file names, never patterns: with literal pathspecs a file called `*` or `:(top)`
// only ever matches itself in add, restore and clean.
const gitEnv = () => ({ ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', GIT_LITERAL_PATHSPECS: '1' });

async function git(cwd: string, args: string[], opts: { maxBuffer?: number } = {}) {
  const { stdout } = await exec('git', [...NO_FSMONITOR, ...args], { cwd, maxBuffer: opts.maxBuffer ?? 20 * 1024 * 1024, env: gitEnv() });
  return stdout;
}

/**
 * A cloned repo can carry config that runs a program. core.fsmonitor runs one on nearly every command and is only a
 * speed-up, so it is always off. Calls CloudCC makes on its own, just to show state (status, diff, log, branches),
 * run whenever a project is opened, so they also skip hooks. Commit, push, pull and checkout keep the user's hooks:
 * the user asked for those.
 */
const NO_FSMONITOR = ['-c', 'core.fsmonitor=false'];
const NO_HOOKS = process.platform === 'win32' ? 'NUL' : '/dev/null';
const READ_ONLY = ['-c', `core.hooksPath=${NO_HOOKS}`];
const readGit = (cwd: string, args: string[], opts?: { maxBuffer?: number }) => git(cwd, [...READ_ONLY, ...args], opts);

export async function isRepo(cwd: string) {
  try {
    return (await readGit(cwd, ['rev-parse', '--is-inside-work-tree'])).trim() === 'true';
  } catch {
    return false;
  }
}

/** Parses `git status --porcelain=v2 --branch -z`. */
export async function gitStatus(cwd: string): Promise<GitStatusResponse> {
  if (!(await isRepo(cwd))) return { isRepo: false, ahead: 0, behind: 0, files: [] };
  const out = await readGit(cwd, ['status', '--porcelain=v2', '--branch', '--untracked-files=all', '-z']);
  const res: GitStatusResponse = { isRepo: true, ahead: 0, behind: 0, files: [] };
  const parts = out.split('\0');
  for (let i = 0; i < parts.length; i++) {
    const line = parts[i];
    if (!line) continue;
    if (line.startsWith('# branch.head ')) res.branch = line.slice(14);
    else if (line.startsWith('# branch.upstream ')) res.upstream = line.slice(18);
    else if (line.startsWith('# branch.ab ')) {
      const m = /\+(\d+) -(\d+)/.exec(line);
      if (m) {
        res.ahead = Number(m[1]);
        res.behind = Number(m[2]);
      }
    } else if (line[0] === '1' || line[0] === 'u') {
      const f = line.split(' ');
      const xy = f[1];
      const p = line[0] === '1' ? f.slice(8).join(' ') : f.slice(10).join(' ');
      pushFile(res.files, p, xy);
    } else if (line[0] === '2') {
      const f = line.split(' ');
      const p = f.slice(9).join(' ');
      i++; // original path follows
      pushFile(res.files, p, f[1]);
    } else if (line[0] === '?') {
      res.files.push({ path: line.slice(2), index: '?', worktree: '?', staged: false, untracked: true });
    }
  }
  try {
    res.remoteUrl = (await readGit(cwd, ['remote', 'get-url', 'origin'])).trim() || undefined;
  } catch {
    /* no origin */
  }
  return res;
}

function pushFile(files: GitFile[], p: string, xy: string) {
  const index = xy[0];
  const worktree = xy[1];
  if (index !== '.') files.push({ path: p, index, worktree: '.', staged: true, untracked: false });
  if (worktree !== '.') files.push({ path: p, index: '.', worktree, staged: false, untracked: false });
}

export async function gitStatusMap(cwd: string): Promise<Map<string, FileEntry['git']>> {
  const s = await gitStatus(cwd);
  const m = new Map<string, FileEntry['git']>();
  for (const f of s.files) {
    const c = f.untracked ? '?' : (f.staged ? f.index : f.worktree);
    const v = (['M', 'A', 'D', 'R', 'U'].includes(c) ? c : 'M') as FileEntry['git'];
    m.set(f.path, f.untracked ? '?' : v);
  }
  return m;
}

export async function gitDiff(cwd: string, file: string | undefined, staged: boolean) {
  const args = ['diff', '--no-color', '--no-ext-diff', '--no-textconv'];
  if (staged) args.push('--cached');
  if (file) args.push('--', file);
  let diff = await readGit(cwd, args);
  if (!diff && file && !staged) {
    // Untracked file: show it as an addition.
    try {
      await exec('git', [...NO_FSMONITOR, ...READ_ONLY, 'diff', '--no-index', '--no-color', '--no-ext-diff', '--no-textconv', '--', '/dev/null', file], { cwd, env: gitEnv() });
    } catch (e) {
      diff = (e as { stdout?: string }).stdout ?? '';
    }
  }
  return diff;
}

export const stage = (cwd: string, paths: string[]) => git(cwd, ['add', '--', ...paths]);
export const unstage = (cwd: string, paths: string[]) => git(cwd, ['restore', '--staged', '--', ...paths]);

export async function discard(cwd: string, paths: string[]) {
  const status = await gitStatus(cwd);
  const untracked = paths.filter((p) => status.files.some((f) => f.path === p && f.untracked));
  const tracked = paths.filter((p) => !untracked.includes(p));
  if (tracked.length) await git(cwd, ['restore', '--', ...tracked]);
  if (untracked.length) await git(cwd, ['clean', '-f', '--', ...untracked]);
}

export async function commit(cwd: string, message: string) {
  if (!message.trim()) throw new Error('Write a commit message first');
  await git(cwd, ['commit', '-m', message]);
  return (await readGit(cwd, ['rev-parse', '--short', 'HEAD'])).trim();
}

async function gitOutput(cwd: string, args: string[]) {
  try {
    const { stdout, stderr } = await exec('git', [...NO_FSMONITOR, ...args], { cwd, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    return `${stdout}${stderr}`.trim();
  } catch (e) {
    const err = e as { stderr?: string; message: string };
    throw new Error((err.stderr || err.message).trim());
  }
}

export const push = (cwd: string) => gitOutput(cwd, ['push', '--set-upstream', 'origin', 'HEAD']);
export const pull = (cwd: string) => gitOutput(cwd, ['pull', '--ff-only']);

export async function branches(cwd: string) {
  const out = await readGit(cwd, ['branch', '--format=%(refname:short)']);
  const current = (await readGit(cwd, ['branch', '--show-current'])).trim();
  return { current, branches: out.split('\n').filter(Boolean) };
}

export async function checkout(cwd: string, branch: string, create?: boolean) {
  // No leading '-': git would read the name as an option.
  if (!/^[\w./][\w./-]*$/.test(branch)) throw new Error('Invalid branch name');
  await gitOutput(cwd, create ? ['switch', '-c', branch] : ['switch', branch]);
}

export async function log(cwd: string) {
  const out = await readGit(cwd, ['log', '-n', '30', '--pretty=format:%h%x1f%s%x1f%an%x1f%at']);
  return out.split('\n').filter(Boolean).map((l) => {
    const [hash, subject, author, at] = l.split('\x1f');
    return { hash, subject, author, date: Number(at) * 1000 };
  });
}

export async function suggestMessage(cwd: string, env: Record<string, string | undefined>) {
  let diff = await readGit(cwd, ['diff', '--cached', '--no-color', '--no-ext-diff', '--no-textconv']);
  if (!diff.trim()) diff = await readGit(cwd, ['diff', '--no-color', '--no-ext-diff', '--no-textconv']);
  if (!diff.trim()) throw new Error('There are no changes to describe');
  if (diff.length > 60_000) diff = diff.slice(0, 60_000) + '\n… (diff truncated)';
  const q = query({
    prompt: `Write one git commit message for this diff. Use the Conventional Commits style (feat:, fix:, refactor:, docs:, chore:…), a subject line under 72 characters, and, only if it helps, a short body after a blank line. Reply with the message only, no quotes or code fences.\n\n${diff}`,
    options: { cwd, maxTurns: 1, tools: [], settingSources: [], persistSession: false, env },
  });
  let text = '';
  for await (const m of q) {
    if (m.type === 'assistant') {
      for (const b of (m.message as any).content ?? []) if (b.type === 'text') text += b.text;
    }
  }
  return text.trim().replace(/^```\w*\n?|```$/g, '').trim();
}

export async function account(): Promise<GitAccountResponse> {
  const res: GitAccountResponse = { gitUser: {}, github: { cliInstalled: false }, gitlab: { cliInstalled: false } };
  try {
    res.gitUser.name = (await exec('git', ['config', '--global', 'user.name'])).stdout.trim() || undefined;
    res.gitUser.email = (await exec('git', ['config', '--global', 'user.email'])).stdout.trim() || undefined;
  } catch {
    /* not configured */
  }
  if (await commandExists('gh')) {
    res.github.cliInstalled = true;
    try {
      res.github.user = (await exec('gh', ['api', 'user', '--jq', '.login'], { timeout: 8000 })).stdout.trim() || undefined;
    } catch {
      /* not logged in */
    }
  }
  if (await commandExists('glab')) {
    res.gitlab.cliInstalled = true;
    try {
      const { stdout, stderr } = await exec('glab', ['auth', 'status'], { timeout: 8000 });
      const m = /Logged in to \S+ as (\S+)/.exec(stdout + stderr);
      if (m) res.gitlab.user = m[1];
    } catch {
      /* not logged in */
    }
  }
  return res;
}
