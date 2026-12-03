// Unpacks a GitHub tarball (.tar.gz) into a folder. Only regular files and
// folders are written, and only inside that folder: links, devices and paths
// that climb out are skipped, because the repo is the visitor's and the
// export then reads it on this server. Server-only.
import 'server-only';

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

export interface TarLimits {
  /** Largest unpacked archive, in bytes. */
  maxBytes: number;
  /** Most files written. */
  maxFiles: number;
}

export const DEFAULT_LIMITS: TarLimits = { maxBytes: 256 * 1024 * 1024, maxFiles: 50_000 };

export class TarError extends Error {}

const BLOCK = 512;

function text(buf: Buffer, start: number, length: number): string {
  const field = buf.subarray(start, start + length);
  const end = field.indexOf(0);
  return field.subarray(0, end === -1 ? length : end).toString('utf8');
}

function octal(buf: Buffer, start: number, length: number): number {
  // Sizes over 8 GiB use base-256; nothing that large is unpacked here.
  if (buf[start]! & 0x80) throw new TarError('An entry is too large.');
  const value = text(buf, start, length).trim();
  return value ? parseInt(value, 8) : 0;
}

/** The pax records of an extended header: "len key=value\n" repeated. */
function paxRecords(data: Buffer): Record<string, string> {
  const out: Record<string, string> = {};
  let at = 0;
  while (at < data.length) {
    const space = data.indexOf(0x20, at);
    if (space === -1) break;
    const len = parseInt(data.subarray(at, space).toString('utf8'), 10);
    if (!len || len <= 0) break;
    const record = data.subarray(space + 1, at + len - 1).toString('utf8');
    const eq = record.indexOf('=');
    if (eq > 0) out[record.slice(0, eq)] = record.slice(eq + 1);
    at += len;
  }
  return out;
}

/**
 * The path below the archive's top folder (GitHub wraps every file in
 * `owner-repo-sha/`), or null when it is unsafe or is the top folder itself.
 */
export function safeRelative(name: string): string | null {
  const parts = name.replace(/\\/g, '/').split('/').filter((p) => p !== '' && p !== '.');
  parts.shift();
  if (!parts.length) return null;
  if (parts.some((p) => p === '..' || p.includes(':') || p.includes('\0'))) return null;
  if (name.startsWith('/')) return null;
  return parts.join('/');
}

/** Unpacks `gz` into `dest`, which must exist. Returns the number of files written. */
export async function extractTarGz(gz: Buffer, dest: string, limits: TarLimits = DEFAULT_LIMITS): Promise<number> {
  let tar: Buffer;
  try {
    tar = gunzipSync(gz, { maxOutputLength: limits.maxBytes });
  } catch (err) {
    const code = (err as { code?: string }).code;
    throw new TarError(code === 'ERR_BUFFER_TOO_LARGE' ? 'The repository is too large to read.' : 'The archive is not valid gzip.');
  }

  const root = path.resolve(dest);
  let files = 0;
  let at = 0;
  let longName: string | null = null;
  let pax: Record<string, string> = {};

  while (at + BLOCK <= tar.length) {
    const header = tar.subarray(at, at + BLOCK);
    if (header.every((b) => b === 0)) break; // end of archive
    const size = octal(header, 124, 12);
    const type = String.fromCharCode(header[156]!) || '0';
    const dataStart = at + BLOCK;
    const data = tar.subarray(dataStart, dataStart + size);
    if (data.length < size) throw new TarError('The archive is cut short.');
    at = dataStart + Math.ceil(size / BLOCK) * BLOCK;

    if (type === 'x') {
      pax = paxRecords(data);
      continue;
    }
    if (type === 'g') continue; // global header: GitHub puts the commit sha there
    if (type === 'L') {
      longName = text(data, 0, data.length);
      continue;
    }

    const prefix = text(header, 345, 155);
    const name = pax.path ?? longName ?? (prefix ? `${prefix}/${text(header, 0, 100)}` : text(header, 0, 100));
    pax = {};
    longName = null;

    if (type !== '0' && type !== '\0' && type !== '5') continue; // links, devices, fifos
    const rel = safeRelative(name);
    if (!rel) continue;
    const target = path.resolve(root, rel);
    if (target !== root && !target.startsWith(root + path.sep)) continue;

    if (type === '5') {
      await mkdir(target, { recursive: true });
      continue;
    }
    if (++files > limits.maxFiles) throw new TarError('The repository has too many files to read.');
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data, { mode: 0o644 });
  }
  return files;
}
