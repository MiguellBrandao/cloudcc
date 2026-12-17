import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// A small, strict .zip reader for plugin uploads. It only writes regular files, under the target folder, within
// size limits: no absolute paths, no "..", no symlinks, no encrypted entries, only stored or deflated data.

export interface UnzipLimits { maxFiles: number; maxFileBytes: number; maxTotalBytes: number }
export const DEFAULT_LIMITS: UnzipLimits = { maxFiles: 2000, maxFileBytes: 20 * 1024 * 1024, maxTotalBytes: 60 * 1024 * 1024 };

export class ZipError extends Error {}

function findEnd(buf: Buffer) {
  // End of central directory record: at least 22 bytes, followed by a comment of up to 64 KB.
  const min = Math.max(0, buf.length - 22 - 0xffff);
  for (let i = buf.length - 22; i >= min; i--) if (buf.readUInt32LE(i) === 0x06054b50) return i;
  throw new ZipError('This is not a .zip file');
}

/** Cleans an entry name into a safe relative path, or returns null for entries to skip. */
function safeName(raw: string): string | null {
  const name = raw.replace(/\\/g, '/');
  if (name.startsWith('/') || /^[a-zA-Z]:/.test(name)) throw new ZipError(`Refused an absolute path in the archive: ${raw}`);
  const parts = name.split('/').filter((p) => p !== '' && p !== '.');
  if (parts.some((p) => p === '..')) throw new ZipError(`Refused a path that leaves the folder: ${raw}`);
  if (parts[0] === '__MACOSX' || parts[parts.length - 1] === '.DS_Store') return null;
  if (!parts.length) return null;
  return parts.join('/');
}

/** Extracts `buf` into `dest` (which must exist and be empty). Returns the number of files and bytes written. */
export function extractZip(buf: Buffer, dest: string, limits: UnzipLimits = DEFAULT_LIMITS): { files: number; bytes: number } {
  const end = findEnd(buf);
  const count = buf.readUInt16LE(end + 10);
  let off = buf.readUInt32LE(end + 16);
  if (count === 0xffff || off === 0xffffffff) throw new ZipError('ZIP64 archives are not supported');
  if (count > limits.maxFiles) throw new ZipError(`The archive has more than ${limits.maxFiles} files`);
  const root = path.resolve(dest);
  let files = 0;
  let bytes = 0;
  for (let i = 0; i < count; i++) {
    if (off + 46 > buf.length || buf.readUInt32LE(off) !== 0x02014b50) throw new ZipError('The archive is damaged');
    const flags = buf.readUInt16LE(off + 8);
    const method = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const size = buf.readUInt32LE(off + 24);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const madeBy = buf.readUInt16LE(off + 4) >> 8;
    const external = buf.readUInt32LE(off + 38);
    const localOff = buf.readUInt32LE(off + 42);
    const rawName = buf.toString(flags & 0x800 ? 'utf8' : 'latin1', off + 46, off + 46 + nameLen);
    off += 46 + nameLen + extraLen + commentLen;

    const name = safeName(rawName);
    if (!name) continue;
    const isDir = rawName.endsWith('/') || rawName.endsWith('\\');
    const unixMode = madeBy === 3 ? external >>> 16 : 0;
    if ((unixMode & 0o170000) === 0o120000) throw new ZipError(`Refused a symbolic link in the archive: ${rawName}`);
    const target = path.resolve(root, name);
    if (target !== root && !target.startsWith(root + path.sep)) throw new ZipError(`Refused a path that leaves the folder: ${rawName}`);
    if (isDir) { fs.mkdirSync(target, { recursive: true }); continue; }

    if (flags & 0x1) throw new ZipError('Encrypted archives are not supported');
    if (size > limits.maxFileBytes) throw new ZipError(`${name} is larger than ${Math.round(limits.maxFileBytes / 1024 / 1024)} MB`);
    if (bytes + size > limits.maxTotalBytes) throw new ZipError(`The archive unpacks to more than ${Math.round(limits.maxTotalBytes / 1024 / 1024)} MB`);
    if (localOff + 30 > buf.length || buf.readUInt32LE(localOff) !== 0x04034b50) throw new ZipError('The archive is damaged');
    const dataStart = localOff + 30 + buf.readUInt16LE(localOff + 26) + buf.readUInt16LE(localOff + 28);
    const data = buf.subarray(dataStart, dataStart + compSize);
    if (data.length !== compSize) throw new ZipError('The archive is damaged');
    let out: Buffer;
    if (method === 0) out = Buffer.from(data);
    else if (method === 8) {
      try { out = zlib.inflateRawSync(data, { maxOutputLength: Math.max(1, size) }); } catch { throw new ZipError(`Could not unpack ${name}`); }
    } else throw new ZipError(`${name} uses a compression method that is not supported`);
    if (out.length !== size) throw new ZipError(`${name} does not match its recorded size`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, out, { mode: unixMode & 0o111 ? 0o755 : 0o644, flag: 'wx' });
    files++;
    bytes += size;
  }
  return { files, bytes };
}
