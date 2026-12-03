// Exports a project by calling the docket-ship core's WebAssembly build
// in-process (D-0017), the only way the dashboard reads a repo (D-0011). The
// core sees only the files handed to it here: a local checkout through reads
// that refuse any path outside its root, or a downloaded repo held in memory.
// scripts/build-wasm.mjs generates ./wasm (D-0020). Server-only.
import 'server-only';

import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

import { exportProject, initSync, type FileEntry, type FileSource } from './wasm/docket_ship_wasm.js';
import moduleBase64 from './wasm/module.js';
import type { ExportResult } from './sheet';

export type { FileEntry, FileSource };

export class ExportError extends Error {}

const CONFIG = 'docket-ship.cfg';

let ready = false;

function load(): void {
  if (ready) return;
  initSync({ module: Buffer.from(moduleBase64, 'base64') });
  ready = true;
}

/**
 * A path the core asks for, as a clean path relative to the root, or null
 * when it is absolute or climbs above the root: it names nothing inside the
 * project. The same rule as `inside_root` in the core's paths.rs.
 */
export function insideRoot(p: string): string | null {
  if (/^[\\/]/.test(p) || /^[A-Za-z]:/.test(p)) return null;
  const parts: string[] = [];
  for (const part of p.split(/[\\/]/)) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (!parts.length) return null;
      parts.pop();
    } else parts.push(part);
  }
  return parts.join('/');
}

/** Exports the project whose root `files` describes. */
export function exportFiles(files: FileSource): ExportResult {
  load();
  let json: string;
  try {
    json = exportProject(files);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes(`no ${CONFIG}`)) throw new ExportError(`The repository has no ${CONFIG} at its root.`);
    throw new ExportError(message);
  }
  return JSON.parse(json) as ExportResult;
}

// ── A checkout on disk ──────────────────────────────────────────────────────

/**
 * The files below `root` on disk. Every path is resolved through links and
 * answered as missing unless it stays inside the root, so a repo's config or
 * a link in it cannot make the export read the server's other files.
 */
export function diskSource(root: string): FileSource {
  const base = realpathSync(root);
  const resolve = (p: string): string | null => {
    const rel = insideRoot(p);
    if (rel === null) return null;
    let real: string;
    try {
      real = realpathSync(path.join(base, rel));
    } catch {
      return null; // missing
    }
    return real === base || real.startsWith(base + path.sep) ? real : null;
  };
  const statOf = (p: string) => {
    const real = resolve(p);
    if (!real) return null;
    try {
      return { real, stat: statSync(real) };
    } catch {
      return null;
    }
  };
  return {
    read(p) {
      const found = statOf(p);
      return found?.stat.isFile() ? readFileSync(found.real) : null;
    },
    list(p) {
      const found = statOf(p);
      if (!found?.stat.isDirectory()) return null;
      const entries: FileEntry[] = [];
      for (const name of readdirSync(found.real)) {
        const child = statOf(p ? `${p}/${name}` : name);
        if (!child) continue; // a link out of the root, or gone meanwhile
        const dir = child.stat.isDirectory();
        entries.push({ name, dir, size: dir ? 0 : child.stat.size });
      }
      return entries;
    },
    exists: (p) => statOf(p) !== null,
    isDir: (p) => statOf(p)?.stat.isDirectory() ?? false,
  };
}

/**
 * Exports the checkout at `dir`: the project rooted at the nearest folder at
 * or above `dir` that holds docket-ship.cfg, as the command line finds it.
 */
export function exportCheckout(dir: string): ExportResult {
  let root = path.resolve(dir);
  while (!existsSync(path.join(root, CONFIG))) {
    const up = path.dirname(root);
    if (up === root) throw new ExportError(`There is no ${CONFIG} in ${dir} or any folder above it.`);
    root = up;
  }
  return exportFiles(diskSource(root));
}

// ── A repo held in memory ───────────────────────────────────────────────────

/** The files of an unpacked archive, by path relative to the repo root. */
export function memorySource(files: ReadonlyMap<string, Uint8Array>): FileSource {
  // Every folder's entries, worked out once: the archive lists files, and
  // their folders follow from their paths.
  const folders = new Map<string, Map<string, FileEntry>>([['', new Map()]]);
  for (const [file, bytes] of files) {
    const parts = file.split('/');
    let parent = '';
    parts.forEach((name, i) => {
      const isFile = i === parts.length - 1;
      const here = parent ? `${parent}/${name}` : name;
      folders.get(parent)!.set(name, { name, dir: !isFile, size: isFile ? bytes.length : 0 });
      if (!isFile && !folders.has(here)) folders.set(here, new Map());
      parent = here;
    });
  }
  const fileAt = (p: string) => {
    const rel = insideRoot(p);
    return rel === null ? undefined : files.get(rel);
  };
  const folderAt = (p: string) => {
    const rel = insideRoot(p);
    return rel === null ? undefined : folders.get(rel);
  };
  return {
    read: (p) => fileAt(p) ?? null,
    list: (p) => {
      const folder = folderAt(p);
      return folder ? [...folder.values()] : null;
    },
    exists: (p) => fileAt(p) !== undefined || folderAt(p) !== undefined,
    isDir: (p) => folderAt(p) !== undefined,
  };
}
