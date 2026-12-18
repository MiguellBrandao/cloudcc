import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ErrorCode, FileEntry, FileReadResponse, LocalFileResponse, MessageParams } from '../shared/api.js';
import { findProject } from './indexer.js';
import { gitStatusMap } from './git.js';

/** An error with an HTTP status. `code` and `params` let the web app show it in the user's language. */
export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: ErrorCode, public params?: MessageParams) {
    super(message);
  }
}

/** Resolves a project id to its folder. Files are only served inside known projects. */
export function projectRoot(projectId: string): string {
  const p = findProject(projectId);
  if (!p) throw new HttpError(404, 'Unknown project', 'unknownProject');
  return p.path;
}

/** Joins a relative path to the root and refuses anything that escapes it, symlinks included. */
export function safeJoin(root: string, rel: string): string {
  const target = path.resolve(root, rel.replace(/^[/\\]+/, ''));
  const rootReal = fs.realpathSync(root);
  let check = target;
  try {
    check = fs.realpathSync(target);
  } catch {
    // New file: check its parent folder instead.
    try {
      check = path.join(fs.realpathSync(path.dirname(target)), path.basename(target));
    } catch {
      check = target;
    }
  }
  if (check !== rootReal && !check.startsWith(rootReal + path.sep)) throw new HttpError(403, 'Path is outside the project', 'outsideProject');
  return target;
}

const MEDIA: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', ico: 'image/x-icon',
  pdf: 'application/pdf', json: 'application/json', md: 'text/markdown', html: 'text/html', css: 'text/css', js: 'text/javascript',
  mp4: 'video/mp4', mp3: 'audio/mpeg', zip: 'application/zip', txt: 'text/plain',
};
const TEXT_EXT = new Set('ts tsx jsx mjs cjs py rb go rs java kt swift c h cpp cs php sh zsh bash yml yaml toml ini env xml sql graphql vue svelte astro lock gitignore dockerfile'.split(' '));

export function mediaType(file: string) {
  const ext = path.extname(file).slice(1).toLowerCase();
  if (TEXT_EXT.has(ext) || TEXT_EXT.has(path.basename(file).toLowerCase())) return 'text/plain; charset=utf-8';
  return MEDIA[ext] ?? 'application/octet-stream';
}

function isBinary(buf: Buffer) {
  const n = Math.min(buf.length, 8000);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return true;
  return false;
}

export async function listDir(projectId: string, rel: string): Promise<FileEntry[]> {
  const root = projectRoot(projectId);
  const dir = safeJoin(root, rel);
  const git = await gitStatusMap(root).catch(() => new Map<string, FileEntry['git']>());
  const entries: FileEntry[] = [];
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    if (d.name === '.git' || d.name === '.DS_Store') continue;
    const full = path.join(dir, d.name);
    let st: fs.Stats;
    try {
      st = fs.statSync(full);
    } catch {
      continue;
    }
    const relPath = path.relative(root, full).split(path.sep).join('/');
    const type = st.isDirectory() ? 'dir' : 'file';
    let status = git.get(relPath);
    if (!status && type === 'dir') {
      for (const [k, v] of git) if (k.startsWith(relPath + '/')) { status = v === '?' ? '?' : 'M'; break; }
    }
    entries.push({ name: d.name, path: relPath, type, size: st.size, mtime: st.mtimeMs, git: status });
  }
  return entries.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
}

const MAX_TEXT = 2 * 1024 * 1024;

export function readFile(projectId: string, rel: string): FileReadResponse {
  const root = projectRoot(projectId);
  const file = safeJoin(root, rel);
  const st = fs.statSync(file);
  if (st.isDirectory()) throw new HttpError(400, 'That is a folder', 'isFolder');
  const mt = mediaType(file);
  if (st.size > MAX_TEXT) return { path: rel, content: '', binary: true, size: st.size, tooLarge: true, mediaType: mt };
  const buf = fs.readFileSync(file);
  const binary = isBinary(buf) || mt.startsWith('image/') && mt !== 'image/svg+xml';
  return { path: rel, content: binary ? '' : buf.toString('utf8'), binary, size: st.size, tooLarge: false, mediaType: mt };
}

// ---- local files by absolute path (images and text Claude points at in a message) ----

export const LOCAL_MAX_IMAGE = 25 * 1024 * 1024;
const LOCAL_MAX_TEXT = 512 * 1024;

/** Resolves an absolute (or ~/) path to an existing regular file. */
export function localFile(p: string): { path: string; size: number } {
  let raw = p.trim();
  if (raw.startsWith('file://')) { try { raw = decodeURIComponent(new URL(raw).pathname); } catch { /* keep */ } }
  if (raw === '~' || raw.startsWith('~/')) raw = path.join(os.homedir(), raw.slice(1));
  if (!raw || !path.isAbsolute(raw) || raw.includes('\0')) throw new HttpError(400, 'An absolute path is needed', 'absolutePathNeeded');
  const file = path.resolve(raw);
  let st: fs.Stats;
  try { st = fs.statSync(file); } catch { throw new HttpError(404, 'That file does not exist', 'fileMissing'); }
  if (st.isDirectory()) throw new HttpError(400, 'That is a folder', 'isFolder');
  if (!st.isFile()) throw new HttpError(400, 'That is not a regular file', 'notRegularFile');
  return { path: file, size: st.size };
}

export function readLocalFile(file: string, size: number): LocalFileResponse {
  const mt = mediaType(file);
  if (mt.startsWith('image/') && mt !== 'image/svg+xml') return { path: file, content: '', binary: true, size, truncated: false, mediaType: mt };
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(Math.min(size, LOCAL_MAX_TEXT));
    const n = fs.readSync(fd, buf, 0, buf.length, 0);
    const head = buf.subarray(0, n);
    if (isBinary(head)) return { path: file, content: '', binary: true, size, truncated: false, mediaType: mt };
    return { path: file, content: head.toString('utf8'), binary: false, size, truncated: size > n, mediaType: mt };
  } finally {
    fs.closeSync(fd);
  }
}

export function writeFile(projectId: string, rel: string, content: string) {
  const file = safeJoin(projectRoot(projectId), rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

export function rawPath(projectId: string, rel: string) {
  const file = safeJoin(projectRoot(projectId), rel);
  if (fs.statSync(file).isDirectory()) throw new HttpError(400, 'That is a folder', 'isFolder');
  return file;
}

export function makeDir(projectId: string, rel: string) {
  fs.mkdirSync(safeJoin(projectRoot(projectId), rel), { recursive: true });
}

export function renamePath(projectId: string, from: string, to: string) {
  const root = projectRoot(projectId);
  const a = safeJoin(root, from);
  const b = safeJoin(root, to);
  if (isRoot(root, a)) throw new HttpError(400, 'Refusing to move the project root', 'deleteProjectRoot');
  if (fs.existsSync(b)) throw new HttpError(409, 'Something with that name already exists', 'nameExists');
  fs.mkdirSync(path.dirname(b), { recursive: true });
  fs.renameSync(a, b);
}

/**
 * True when `target` (already passed through safeJoin) is the project folder itself. Comparing the resolved and real
 * paths catches spellings like './', 'a/..' or a link back to the root, which a check on the raw text would miss.
 */
function isRoot(root: string, target: string) {
  const rootReal = fs.realpathSync(root);
  if (path.resolve(target) === path.resolve(root) || path.resolve(target) === rootReal) return true;
  try {
    return fs.realpathSync(target) === rootReal;
  } catch {
    return false;
  }
}

export function deletePath(projectId: string, rel: string) {
  const root = projectRoot(projectId);
  const target = safeJoin(root, rel);
  if (!rel || isRoot(root, target)) throw new HttpError(400, 'Refusing to delete the project root', 'deleteProjectRoot');
  fs.rmSync(target, { recursive: true, force: false });
}

export function saveUpload(projectId: string, dirRel: string, name: string, data: Buffer) {
  const clean = path.basename(name).replace(/[\0]/g, '');
  if (!clean) throw new HttpError(400, 'Bad file name', 'badFileName');
  const file = safeJoin(projectRoot(projectId), path.join(dirRel, clean));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
  return path.relative(projectRoot(projectId), file).split(path.sep).join('/');
}

export function claudeMdPreview(projectPath: string) {
  try {
    const buf = fs.readFileSync(path.join(projectPath, 'CLAUDE.md'));
    return buf.subarray(0, 4096).toString('utf8');
  } catch {
    return undefined;
  }
}
