// What changed since this browser's last visit. The dashboard has no
// accounts (D-0013), so the "seen" state lives in the browser: each visit
// stores every doc's status, and a session compares against what was stored
// when it began, so a reload inside one session keeps its revision clouds.
import type { Overview } from './overview-types';

/** repo name → doc id → status */
export type Seen = Record<string, Record<string, string>>;

export interface Closed {
  key: string;
  id: string;
  title: string;
}

export interface Changes {
  /** "visit": compared with this browser's last visit; "recent": no record yet. */
  mode: 'visit' | 'recent';
  /** `${repo}/${id}` → delta number, in reading order, for entries on the page. */
  delta: Map<string, number>;
  /** Tickets finished since the last visit, per repo. */
  closed: Record<string, Closed[]>;
  /** Changed entries the sheet does not list, per repo. */
  hidden: Record<string, { decisions: number; tickets: number }>;
  /** Every change, listed or not. */
  total: number;
}

const LIVE = new Set(['open', 'doing']);
const FINISHED = new Set(['done', 'dropped']);

export const SEEN_KEY = 'docket-ship:seen';
export const SESSION_KEY = 'docket-ship:session-baseline';

/** Anything that carries per-repo statuses: overview sheets or register repos. */
export interface Tracked {
  name: string;
  snapshot: Record<string, string>;
  recent: string[];
}

export function snapshotOf(repos: Tracked[]): Seen {
  return Object.fromEntries(repos.map((r) => [r.name, r.snapshot]));
}

/**
 * `${repo}/${id}` of every live ticket and decision that changed: against the
 * baseline when there is one, else decisions dated in the last 7 days. A repo
 * the baseline has never seen counts nothing as changed.
 */
export function changedKeys(repos: Tracked[], baseline: Seen | null): Set<string> {
  const keys = new Set<string>();
  for (const repo of repos) {
    const before = baseline?.[repo.name];
    if (baseline && !before) continue;
    for (const [id, status] of Object.entries(repo.snapshot)) {
      if (FINISHED.has(status)) continue;
      if (before ? before[id] !== status : repo.recent.includes(id)) keys.add(`${repo.name}/${id}`);
    }
  }
  return keys;
}

/** Delta numbers for the changed keys, in the order the page lists them. */
export function numberInOrder(listed: string[], changed: Set<string>): Map<string, number> {
  const delta = new Map<string, number>();
  for (const key of listed) if (changed.has(key) && !delta.has(key)) delta.set(key, delta.size + 1);
  return delta;
}

/**
 * Finds every changed decision and ticket in each repo, numbers the ones the
 * page lists in reading order, and counts the rest so nothing changed goes
 * unreported. Ticket and decision statuses do not overlap, so the status
 * says which kind an id is.
 */
export function computeChanges(overview: Overview, baseline: Seen | null): Changes {
  const delta = new Map<string, number>();
  const closed: Record<string, Closed[]> = {};
  const hidden: Changes['hidden'] = {};
  let n = 0;
  let unlisted = 0;
  for (const sheet of overview.sheets) {
    const before = baseline?.[sheet.name];
    // A repo this browser has never seen counts nothing as changed.
    if (baseline && !before) continue;
    const prefix = `${sheet.name}/`;
    const changed = new Set(
      [...changedKeys([sheet], baseline)].map((key) => key.slice(prefix.length)),
    );
    const listed = new Set<string>();
    for (const r of sheet.revisions) {
      listed.add(r.id);
      if (changed.has(r.id)) delta.set(`${sheet.name}/${r.id}`, ++n);
    }
    for (const t of sheet.notices) {
      listed.add(t.id);
      if (changed.has(t.id)) delta.set(`${sheet.name}/${t.id}`, ++n);
    }
    const counts = { decisions: 0, tickets: 0 };
    for (const id of changed) {
      if (listed.has(id)) continue;
      if (LIVE.has(sheet.snapshot[id])) counts.tickets++;
      else counts.decisions++;
    }
    if (counts.decisions || counts.tickets) {
      hidden[sheet.name] = counts;
      unlisted += counts.decisions + counts.tickets;
    }
    if (!before) continue;
    const list: Closed[] = [];
    for (const [id, title] of Object.entries(sheet.closedTitles)) {
      if (LIVE.has(before[id] ?? '')) {
        const key = `${sheet.name}/${id}`;
        delta.set(key, ++n);
        list.push({ key, id, title });
      }
    }
    if (list.length) closed[sheet.name] = list;
  }
  return { mode: baseline ? 'visit' : 'recent', delta, closed, hidden, total: n + unlisted };
}

function parse(text: string | null): Seen | null {
  if (!text || text === 'none') return null;
  try {
    const value = JSON.parse(text) as unknown;
    return value && typeof value === 'object' ? (value as Seen) : null;
  } catch {
    return null;
  }
}

/**
 * Reads the session's baseline (fixing it on the session's first page view)
 * and records the current statuses as seen. Browser only.
 */
export function takeBaseline(current: Seen): Seen | null {
  try {
    let stored = sessionStorage.getItem(SESSION_KEY);
    if (stored === null) {
      stored = localStorage.getItem(SEEN_KEY) ?? 'none';
      sessionStorage.setItem(SESSION_KEY, stored);
    }
    localStorage.setItem(SEEN_KEY, JSON.stringify(current));
    return parse(stored);
  } catch {
    // Storage blocked: behave as a first visit.
    return null;
  }
}
