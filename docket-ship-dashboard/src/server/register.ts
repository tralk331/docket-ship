// Reads every repo through the core's export (D-0011, D-0017). The dashboard
// never writes to a repo (D-0010). Two sources:
//
// - `config`: the local checkouts listed in DASHBOARD_CONFIG, re-read at most
//   every `refreshMinutes`, with the latest result kept in memory.
// - `github`: the demo site (D-0015). Each visitor's session cookie names the
//   repos they picked; github-repos.ts reads them with the visitor's token.
//
// Server-only: importing this from client code fails the build.
import 'server-only';

import { execFile } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { getRequestEvent } from '@solidjs/web';
import * as v from 'valibot';
import { env } from 'virtual:solid-env/server';

import type { Access, Connect, Overview, Register, Repo, Sheet } from '../lib/overview-types';
import { normalizeDocs, type RawDoc } from './docs';
import { exportCheckout } from './export-core';
import { appSettings, installUrl, MAX_REPOS, sessionOf, type ChosenRepo, type Session } from './github-app';
import { exportAt, GitHubError, headCommit, installedRepos, PROVEN_FOR_MS } from './github-repos';
import { buildSheet, type ExportResult } from './sheet';
import { TarError } from './tar';

const ConfigSchema = v.object({
  refreshMinutes: v.optional(v.pipe(v.number(), v.minValue(1)), 10),
  repos: v.array(
    v.object({
      name: v.pipe(v.string(), v.minLength(1)),
      /** A local checkout, relative to the config file. */
      path: v.pipe(v.string(), v.minLength(1)),
      /** The repo on its web host, e.g. https://github.com/org/repo. */
      webUrl: v.optional(v.pipe(v.string(), v.url())),
      /** A file link template with {branch} and {path}, for hosts whose links differ from GitHub's. */
      fileUrl: v.optional(v.pipe(v.string(), v.includes('{path}'))),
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

/** One repo to show, whichever source it came from. */
interface RepoState {
  name: string;
  webUrl?: string;
  fileUrl?: string;
  read: RepoRead | undefined;
}

/** What every view is built from. */
interface Current {
  now: Date;
  intervalMinutes: number;
  repos: RepoState[];
  configError: Overview['configError'];
  access: Access;
}

// ── Source: the config file ─────────────────────────────────────────────────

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

function git(cwd: string, args: string[]): Promise<string | null> {
  return new Promise((resolve) => {
    execFile('git', ['-C', cwd, ...args], { timeout: 10_000 }, (err, stdout) => {
      resolve(err ? null : stdout.trim() || null);
    });
  });
}

async function readRepo(name: string, dir: string): Promise<void> {
  const previous = reads.get(name);
  const at = new Date();
  try {
    const folder = await stat(dir).catch(() => null);
    if (!folder?.isDirectory()) throw new Error(`There is no folder at ${dir}.`);
    const data = exportCheckout(dir);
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
      failure: { at, message: (err as Error).message },
    });
  }
}

async function refresh(config: Config, dir: string): Promise<void> {
  await Promise.all(config.repos.map((r) => readRepo(r.name, path.resolve(dir, r.path))));
  lastRefresh = Date.now();
}

/** Loads the config and makes sure every repo has been read at least once. */
async function fromConfig(now: Date): Promise<Current> {
  const access: Access = { source: 'config' };
  const loaded = await loadConfig();
  if ('error' in loaded) {
    return { now, intervalMinutes: 10, repos: [], configError: loaded.error, access };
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
  return {
    now,
    intervalMinutes: config.refreshMinutes,
    repos: config.repos.map((r) => ({ name: r.name, webUrl: r.webUrl, fileUrl: r.fileUrl, read: reads.get(r.name) })),
    configError: null,
    access,
  };
}

// ── Source: the visitor's GitHub repos ──────────────────────────────────────

/** Repo names as the views show and route them: the repo's name, with its owner when two share one. */
export function displayNames(repos: ChosenRepo[]): string[] {
  const count = new Map<string, number>();
  for (const r of repos) count.set(r.repo, (count.get(r.repo) ?? 0) + 1);
  return repos.map((r) => (count.get(r.repo)! > 1 ? `${r.owner}-${r.repo}` : r.repo));
}

function failureText(err: unknown): string {
  if (err instanceof GitHubError || err instanceof TarError) return err.message;
  // Unexpected: log the error (never the token, which no error carries) and keep the page up.
  console.error('[dashboard] reading a GitHub repo failed:', err);
  return 'The repository could not be read.';
}

async function readGitHubRepo(session: Session, r: ChosenRepo, name: string): Promise<RepoState> {
  const base = { name, webUrl: `https://github.com/${r.owner}/${r.repo}` };
  try {
    const sha = await headCommit(session.token, r);
    const result = await exportAt(session.token, r, sha);
    return {
      ...base,
      read: {
        data: result.data,
        readAt: result.readAt,
        branch: r.branch,
        commit: sha.slice(0, 7),
        failure: result.failure ? { at: result.readAt, message: result.failure } : null,
      },
    };
  } catch (err) {
    // No access proven: show nothing from the cache.
    return {
      ...base,
      read: { data: null, readAt: null, branch: r.branch, commit: null, failure: { at: new Date(), message: failureText(err) } },
    };
  }
}

async function fromGitHub(now: Date): Promise<Current> {
  const app = appSettings()!;
  const event = getRequestEvent();
  const session = event ? sessionOf(event.locals) : null;
  const access: Access = { source: 'github', login: session?.login ?? null, installUrl: installUrl(app) };
  const intervalMinutes = Math.max(1, Math.round(PROVEN_FOR_MS / 60_000));
  if (!session) return { now, intervalMinutes, repos: [], configError: null, access };
  const names = displayNames(session.repos);
  const repos = await Promise.all(session.repos.map((r, i) => readGitHubRepo(session, r, names[i]!)));
  return { now, intervalMinutes, repos, configError: null, access };
}

// ── Views ───────────────────────────────────────────────────────────────────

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

function current(): Promise<Current> {
  const now = new Date();
  return appSettings() ? fromGitHub(now) : fromConfig(now);
}

/** Who is signed in, without reading any repo: for the masthead. */
export function readAccess(): Access {
  const app = appSettings();
  if (!app) return { source: 'config' };
  const event = getRequestEvent();
  const session = event ? sessionOf(event.locals) : null;
  return { source: 'github', login: session?.login ?? null, installUrl: installUrl(app) };
}

function metaOf(repo: RepoState, now: Date) {
  const read = repo.read;
  return {
    name: repo.name,
    branch: read?.branch ?? null,
    commit: read?.commit ?? null,
    readLabel: read?.readAt ? timeLabel(read.readAt, now) : null,
    failure: read?.failure ? { at: timeLabel(read.failure.at, now), message: read.failure.message } : null,
  };
}

export async function readOverview(): Promise<Overview> {
  const { now, intervalMinutes, repos, configError, access } = await current();
  const sheets: Sheet[] = repos.map((repo) => buildSheet(metaOf(repo, now), repo.read?.data ?? null, now));
  return { dateLabel: dateLabel(now), intervalMinutes, sheets, configError, access };
}

export async function readRegister(): Promise<Register> {
  const { now, intervalMinutes, repos: states, configError, access } = await current();
  const repos: Repo[] = states.map((repo) => {
    const meta = metaOf(repo, now);
    const data = repo.read?.data ?? null;
    const docs = normalizeDocs(
      repo.name,
      (data?.docs ?? []) as RawDoc[],
      { webUrl: repo.webUrl, fileUrl: repo.fileUrl, branch: meta.branch },
      now,
    );
    // The same snapshot and recent list the overview's sheet carries.
    const sheet = buildSheet(meta, data, now);
    return { ...meta, issues: data?.issues ?? [], docs, snapshot: sheet.snapshot, recent: sheet.recent };
  });
  return { dateLabel: dateLabel(now), intervalMinutes, repos, configError, access };
}

/** The repos the visitor may pick from, grouped by installation. */
export async function readConnect(): Promise<Connect> {
  const access = readAccess();
  const base: Connect = { access, installations: [], maxRepos: MAX_REPOS, error: null };
  const app = appSettings();
  const event = getRequestEvent();
  const session = app && event ? sessionOf(event.locals) : null;
  if (!session) return base;
  const chosen = new Set(session.repos.map((r) => `${r.owner}/${r.repo}`));
  try {
    const installations = await installedRepos(session.token);
    return {
      ...base,
      installations: installations.map((i) => ({
        account: i.account,
        repos: i.repos.map((r) => {
          const fullName = `${r.owner}/${r.repo}`;
          return { fullName, repo: r.repo, branch: r.branch, private: r.private, chosen: chosen.has(fullName) };
        }),
      })),
    };
  } catch (err) {
    return { ...base, error: failureText(err) };
  }
}
