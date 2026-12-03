// Reads a demo visitor's repos from GitHub with the visitor's own token
// (D-0015). Every read first asks GitHub for the branch's commit with that
// token, which proves the visitor may read the repo; only then is the export
// cached for that commit served, or the repo downloaded at that commit and
// exported. The token is used for the request and never kept. Server-only.
import 'server-only';

import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { ChosenRepo } from './github-app';
import { ExportError, runExport } from './export-cli';
import type { ExportResult } from './sheet';
import { extractTarGz } from './tar';

const API = 'https://api.github.com';
const MAX_TARBALL = 64 * 1024 * 1024;

export class GitHubError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function headers(token: string, accept = 'application/vnd.github+json'): Record<string, string> {
  return {
    authorization: `Bearer ${token}`,
    accept,
    'x-github-api-version': '2022-11-28',
    'user-agent': 'docket-ship-dashboard',
  };
}

async function api<T>(token: string, url: string): Promise<T> {
  const res = await fetch(url.startsWith('http') ? url : `${API}${url}`, {
    headers: headers(token),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new GitHubError(res.status, `GitHub answered ${res.status} for ${new URL(res.url).pathname}.`);
  return (await res.json()) as T;
}

// ── The visitor and their repos ─────────────────────────────────────────────

export async function viewerLogin(token: string): Promise<string> {
  return (await api<{ login: string }>(token, '/user')).login;
}

export interface InstalledRepo {
  owner: string;
  repo: string;
  branch: string;
  private: boolean;
}

export interface Installation {
  account: string;
  repos: InstalledRepo[];
}

interface RawRepo {
  name: string;
  owner: { login: string };
  private: boolean;
  default_branch: string;
}

/** Every repo the visitor can read through the app's installations. */
export async function installedRepos(token: string): Promise<Installation[]> {
  const { installations } = await api<{ installations: { id: number; account: { login: string } | null }[] }>(
    token,
    '/user/installations?per_page=100',
  );
  return Promise.all(
    installations.map(async (inst) => {
      const repos: InstalledRepo[] = [];
      // Up to 500 repos per installation is plenty for picking a few.
      for (let page = 1; page <= 5; page++) {
        const body = await api<{ repositories: RawRepo[] }>(
          token,
          `/user/installations/${inst.id}/repositories?per_page=100&page=${page}`,
        );
        for (const r of body.repositories) {
          repos.push({ owner: r.owner.login, repo: r.name, branch: r.default_branch, private: r.private });
        }
        if (body.repositories.length < 100) break;
      }
      repos.sort((a, b) => a.repo.localeCompare(b.repo));
      return { account: inst.account?.login ?? String(inst.id), repos };
    }),
  );
}

// ── Reading one repo ────────────────────────────────────────────────────────

const repoKey = (r: ChosenRepo) => `${r.owner}/${r.repo}`;
const hashOf = (token: string) => createHash('sha256').update(token).digest('base64url').slice(0, 22);

// The branch's last commit per repo, with GitHub's ETag: a conditional
// request answered 304 costs no rate limit. The ETag is shared between
// visitors, but GitHub checks the asking token before it answers 304.
const heads = new Map<string, { etag: string; sha: string }>();
// Access this token proved for this repo, briefly, so moving between pages
// does not ask GitHub every time.
const proven = new Map<string, { sha: string; at: number }>();
export const PROVEN_FOR_MS = 60_000;

/** The sha at the tip of the branch, read with the visitor's token. */
export async function headCommit(token: string, r: ChosenRepo): Promise<string> {
  const key = `${hashOf(token)} ${repoKey(r)}@${r.branch}`;
  const recent = proven.get(key);
  if (recent && Date.now() - recent.at < PROVEN_FOR_MS) return recent.sha;

  const headKey = `${repoKey(r)}@${r.branch}`;
  const known = heads.get(headKey);
  const url = `${API}/repos/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.repo)}/commits/${encodeURIComponent(r.branch)}`;
  const res = await fetch(url, {
    headers: {
      ...headers(token, 'application/vnd.github.sha'),
      ...(known ? { 'if-none-match': known.etag } : {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
  let sha: string;
  if (res.status === 304 && known) {
    sha = known.sha;
  } else if (res.ok) {
    sha = (await res.text()).trim();
    const etag = res.headers.get('etag');
    if (etag) heads.set(headKey, { etag, sha });
  } else if (res.status === 404 || res.status === 403 || res.status === 401) {
    throw new GitHubError(
      res.status,
      res.status === 401
        ? 'GitHub did not accept the sign-in; sign in again.'
        : `Not readable: the app is not installed on ${repoKey(r)}, the branch ${r.branch} is gone, or you lost access.`,
    );
  } else {
    throw new GitHubError(res.status, `GitHub answered ${res.status} when reading ${repoKey(r)}.`);
  }
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new GitHubError(502, `GitHub gave no commit for ${repoKey(r)}.`);
  proven.set(key, { sha, at: Date.now() });
  if (proven.size > 5000) proven.delete(proven.keys().next().value!);
  return sha;
}

interface CachedExport {
  data: ExportResult | null;
  readAt: Date;
  /** Set when the export of this commit failed; a commit does not change, so neither will that. */
  failure: string | null;
}

// Exports by commit: the same commit gives the same export, whoever asks.
// Served only after headCommit has proven access with the asker's token.
const exports = new Map<string, CachedExport>();
const MAX_EXPORTS = 200;
const running = new Map<string, Promise<CachedExport>>();

// At most a couple of downloads and exports at once.
let slots = 2;
const waiting: (() => void)[] = [];
async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (slots === 0) await new Promise<void>((resolve) => waiting.push(resolve));
  else slots--;
  try {
    return await fn();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else slots++;
  }
}

async function download(token: string, r: ChosenRepo, sha: string): Promise<Buffer> {
  // GitHub redirects to codeload with a short-lived signed URL; fetch drops
  // the Authorization header on that cross-origin hop.
  const res = await fetch(
    `${API}/repos/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.repo)}/tarball/${sha}`,
    { headers: headers(token), signal: AbortSignal.timeout(60_000) },
  );
  if (!res.ok || !res.body) throw new GitHubError(res.status, `GitHub answered ${res.status} to the download of ${repoKey(r)}.`);
  const size = Number(res.headers.get('content-length') ?? 0);
  if (size > MAX_TARBALL) throw new GitHubError(413, `${repoKey(r)} is too large to read.`);
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of res.body as AsyncIterable<Uint8Array>) {
    total += chunk.byteLength;
    if (total > MAX_TARBALL) throw new GitHubError(413, `${repoKey(r)} is too large to read.`);
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function exportCommit(token: string, r: ChosenRepo, sha: string): Promise<CachedExport> {
  const gz = await download(token, r, sha);
  const dir = await mkdtemp(path.join(tmpdir(), 'docket-ship-'));
  try {
    await extractTarGz(gz, dir);
    try {
      return { data: await runExport(dir, { exact: true }), readAt: new Date(), failure: null };
    } catch (err) {
      if (err instanceof ExportError) return { data: null, readAt: new Date(), failure: err.message };
      throw err;
    }
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

/**
 * The export of `r` at `sha`. Call only after headCommit returned `sha` for
 * this visitor's token. Download failures throw and are not cached.
 */
export async function exportAt(token: string, r: ChosenRepo, sha: string): Promise<CachedExport> {
  const key = `${repoKey(r)}@${sha}`;
  const hit = exports.get(key);
  if (hit) {
    exports.delete(key);
    exports.set(key, hit); // most recently used last
    return hit;
  }
  let job = running.get(key);
  if (!job) {
    job = withSlot(() => exportCommit(token, r, sha))
      .then((result) => {
        exports.set(key, result);
        if (exports.size > MAX_EXPORTS) exports.delete(exports.keys().next().value!);
        return result;
      })
      .finally(() => running.delete(key));
    running.set(key, job);
  }
  return job;
}
