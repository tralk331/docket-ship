// Reads every configured repo through the CLI's JSON export (D-0011) and
// keeps the latest result in memory. The dashboard never writes to a repo
// (D-0010). Server-only: importing this from client code fails the build.
import 'server-only';

import { execFile } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import * as v from 'valibot';
import { env } from 'virtual:solid-env/server';

import type { Overview, Sheet } from '../lib/overview-types';
import { buildSheet, type ExportResult } from './sheet';

const run = promisify(execFile);

const ConfigSchema = v.object({
  refreshMinutes: v.optional(v.pipe(v.number(), v.minValue(1)), 10),
  repos: v.array(
    v.object({
      name: v.pipe(v.string(), v.minLength(1)),
      /** A local checkout, relative to the config file. */
      path: v.pipe(v.string(), v.minLength(1)),
    }),
  ),
});
type Config = v.InferOutput<typeof ConfigSchema>;

interface RepoRead {
  data: ExportResult | null;
  readAt: Date | null;
  branch: string | null;
  commit: string | null;
  failure: { at: Date; message: string } | null;
}

const reads = new Map<string, RepoRead>();
let lastRefresh = 0;
let inflight: Promise<void> | null = null;

async function loadConfig(): Promise<{ config: Config; dir: string } | { error: Overview['configError'] }> {
  const file = path.resolve(env.DASHBOARD_CONFIG);
  let raw: string;
  try {
    raw = await readFile(file, 'utf8');
  } catch {
    return { error: { path: file, message: 'The file does not exist.' } };
  }
  try {
    const parsed = v.safeParse(ConfigSchema, JSON.parse(raw));
    if (!parsed.success) {
      const issue = parsed.issues[0];
      const where = v.getDotPath(issue);
      return { error: { path: file, message: `${where ? `${where}: ` : ''}${issue.message}` } };
    }
    return { config: parsed.output, dir: path.dirname(file) };
  } catch (err) {
    return { error: { path: file, message: `Not valid JSON: ${(err as Error).message}` } };
  }
}

async function git(cwd: string, args: string[]): Promise<string | null> {
  try {
    const { stdout } = await run('git', ['-C', cwd, ...args], { timeout: 10_000 });
    return stdout.trim() || null;
  } catch {
    return null;
  }
}

function firstLine(err: unknown): string {
  const e = err as { stderr?: string; message?: string; code?: string };
  if (e.code === 'ENOENT') return `Could not start ${env.PYTHON}. Set PYTHON to a Python 3.8+ executable.`;
  const text = (e.stderr?.trim() || e.message || String(err)).split('\n').filter(Boolean);
  return text[text.length - 1] ?? 'The export failed.';
}

async function readRepo(name: string, dir: string): Promise<void> {
  const previous = reads.get(name);
  const at = new Date();
  try {
    const folder = await stat(dir).catch(() => null);
    if (!folder?.isDirectory()) throw new Error(`There is no folder at ${dir}.`);
    const cli = path.resolve(env.DOCKET_SHIP_CLI);
    const { stdout } = await run(env.PYTHON, [cli, 'export', '--json'], {
      cwd: dir,
      timeout: 60_000,
      maxBuffer: 64 * 1024 * 1024,
    });
    const data = JSON.parse(stdout) as ExportResult;
    const [branch, commit] = await Promise.all([
      git(dir, ['rev-parse', '--abbrev-ref', 'HEAD']),
      git(dir, ['log', '-1', '--format=%h']),
    ]);
    reads.set(name, { data, readAt: at, branch, commit, failure: null });
  } catch (err) {
    // Keep the last good read; the sheet says it is stale and why.
    reads.set(name, {
      data: previous?.data ?? null,
      readAt: previous?.readAt ?? null,
      branch: previous?.branch ?? null,
      commit: previous?.commit ?? null,
      failure: { at, message: firstLine(err) },
    });
  }
}

async function refresh(config: Config, dir: string): Promise<void> {
  await Promise.all(config.repos.map((r) => readRepo(r.name, path.resolve(dir, r.path))));
  lastRefresh = Date.now();
}

const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

function timeLabel(at: Date, now: Date): string {
  return at.toDateString() === now.toDateString()
    ? timeFmt.format(at)
    : `${dayFmt.format(at)} ${timeFmt.format(at)}`;
}

function dateLabel(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('weekday')} ${get('day')} ${get('month')} ${get('year')}`;
}

export async function readOverview(): Promise<Overview> {
  const now = new Date();
  const loaded = await loadConfig();
  if ('error' in loaded) {
    return { dateLabel: dateLabel(now), intervalMinutes: 10, sheets: [], configError: loaded.error };
  }
  const { config, dir } = loaded;
  const stale = Date.now() - lastRefresh > config.refreshMinutes * 60_000;
  const missing = config.repos.some((r) => !reads.has(r.name));
  if (stale || missing) {
    inflight ??= refresh(config, dir).finally(() => {
      inflight = null;
    });
    // First read of a repo: wait for it. Later: serve the last read and
    // refresh in the background.
    if (missing) await inflight;
  }

  const sheets: Sheet[] = config.repos.map((repo) => {
    const read = reads.get(repo.name);
    return buildSheet(
      {
        name: repo.name,
        branch: read?.branch ?? null,
        commit: read?.commit ?? null,
        readLabel: read?.readAt ? timeLabel(read.readAt, now) : null,
        failure: read?.failure
          ? { at: timeLabel(read.failure.at, now), message: read.failure.message }
          : null,
      },
      read?.data ?? null,
      now,
    );
  });

  return { dateLabel: dateLabel(now), intervalMinutes: config.refreshMinutes, sheets, configError: null };
}
