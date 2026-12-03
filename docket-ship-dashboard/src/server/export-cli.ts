// Runs `docket-ship export --json`, the only way the dashboard reads a repo
// (D-0011). Server-only.
import 'server-only';

import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { env } from 'virtual:solid-env/server';

import type { ExportResult } from './sheet';

const run = promisify(execFile);

/** Exit code the CLI uses for "no docket-ship.cfg here". */
const NOT_A_PROJECT = 3;

export class ExportError extends Error {}

function firstLine(err: unknown): string {
  const e = err as { stderr?: string; message?: string; code?: string | number };
  if (e.code === 'ENOENT') return `Could not start ${env.DOCKET_SHIP_BIN}. Set DOCKET_SHIP_BIN to the docket-ship binary.`;
  const text = (e.stderr?.trim() || e.message || String(err)).split('\n').filter(Boolean);
  return text[text.length - 1] ?? 'The export failed.';
}

/**
 * Exports the project at `root`. With `exact`, `root` itself must hold
 * docket-ship.cfg (the CLI does not look in folders above it), which is how
 * a downloaded repo is read.
 */
export async function runExport(root: string, opts: { exact?: boolean } = {}): Promise<ExportResult> {
  // A bare name is looked up on PATH; anything with a folder is a path.
  const bin = /[\\/]/.test(env.DOCKET_SHIP_BIN) ? path.resolve(env.DOCKET_SHIP_BIN) : env.DOCKET_SHIP_BIN;
  const args = opts.exact ? ['--root', root, 'export', '--json'] : ['export', '--json'];
  try {
    const { stdout } = await run(bin, args, {
      cwd: root,
      timeout: 60_000,
      maxBuffer: 64 * 1024 * 1024,
    });
    return JSON.parse(stdout) as ExportResult;
  } catch (err) {
    if ((err as { code?: unknown }).code === NOT_A_PROJECT) {
      throw new ExportError('The repository has no docket-ship.cfg at its root.');
    }
    throw new ExportError(firstLine(err));
  }
}
