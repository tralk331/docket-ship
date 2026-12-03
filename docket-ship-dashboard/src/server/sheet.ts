// Turns one repo's `docket-ship export --json` output into the overview's
// sheet. Pure: no I/O, so the rules below are tested directly.
import type {
  Issue,
  Notice,
  Priority,
  Revision,
  Sheet,
  TicketStatus,
} from '../lib/overview-types';

/** The parts of the export contract (docs/spec/export.md) this reads. */
export interface ExportDoc {
  id: string;
  type: 'spec' | 'decision' | 'ticket' | string;
  title?: string | null;
  status?: string | null;
  /** When the decision was made: YYYY-MM-DD, YYYY-MM or YYYY (D-0022). */
  date?: string | null;
  /** The day it was written down, when later than `date`. */
  recorded?: string | null;
  supersedes?: string[] | null;
  blocked_by?: string[] | null;
  assignee?: string | null;
  priority?: string | null;
}

export interface ExportResult {
  format: number;
  docs: ExportDoc[];
  issues: Issue[];
}

export const REVISIONS_SHOWN = 3;
export const NOTICES_SHOWN = 5;
const RECENT_DAYS = 7;

const PRIORITY_RANK: Record<Priority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
const FINISHED = new Set(['done', 'dropped']);

function priorityOf(doc: ExportDoc): Priority {
  const p = doc.priority;
  return p === 'urgent' || p === 'high' || p === 'low' ? p : 'normal';
}

/** A day ("2026-11-12"), the only precision that counts as recent (D-0022). */
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A decision's date as precise as it is known (D-0022): "2026-11-12" as
 * "12 Nov", "2026-11" as "Nov", "2026" as "2026", with the year when it is
 * not `now`'s year.
 */
export function formatDecisionDate(date: string | null | undefined, now: Date): string {
  if (!date) return 'undated';
  const [y, m, day] = date.split('-').map(Number);
  if (!y || /^\d{4}$/.test(date)) return date;
  const d = new Date(Date.UTC(y, (m ?? 1) - 1, day ?? 1));
  if (Number.isNaN(d.getTime())) return date;
  const sameYear = y === now.getUTCFullYear();
  return d.toLocaleDateString('en-GB', {
    day: day ? 'numeric' : undefined,
    month: 'short',
    year: sameYear ? undefined : 'numeric',
    timeZone: 'UTC',
  });
}

/** Newest first: by date, then by id, undated last. */
function byNewest(a: ExportDoc, b: ExportDoc): number {
  const da = a.date ?? '';
  const db = b.date ?? '';
  if (da !== db) return da < db ? 1 : -1;
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
}

/**
 * The first few notices, plus every held ticket (so the blocked count traces
 * to rows) and every open ticket holding one of those (so a held-by line
 * never names a ticket the sheet does not show). Keeps the index order.
 */
export function shownNotices(notices: Notice[]): Notice[] {
  const shown = new Set(
    notices.filter((n, i) => i < NOTICES_SHOWN || n.heldBy.length > 0).map((n) => n.id),
  );
  for (const n of notices) if (shown.has(n.id)) for (const b of n.heldBy) shown.add(b);
  return notices.filter((n) => shown.has(n.id));
}

export interface SheetMeta {
  name: string;
  branch: string | null;
  commit: string | null;
  readLabel: string | null;
  failure: Sheet['failure'];
}

export function buildSheet(meta: SheetMeta, data: ExportResult | null, now: Date): Sheet {
  const docs = data?.docs ?? [];
  const tickets = docs.filter((d) => d.type === 'ticket');
  const decisions = docs.filter((d) => d.type === 'decision');
  const statusById = new Map(tickets.map((t) => [t.id, t.status ?? 'open']));

  const live = tickets.filter((t) => t.status === 'open' || t.status === 'doing');
  const notices: Notice[] = live
    .map((t) => ({
      id: t.id,
      title: t.title ?? t.id,
      status: t.status as TicketStatus,
      priority: priorityOf(t),
      assignee: t.assignee ?? null,
      heldBy: (t.blocked_by ?? []).filter((b) => !FINISHED.has(statusById.get(b) ?? '')),
    }))
    // The index's order: doing first, then priority, then id.
    .sort(
      (a, b) =>
        Number(b.status === 'doing') - Number(a.status === 'doing') ||
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
        (a.id < b.id ? -1 : 1),
    );

  const newest = [...decisions].sort(byNewest);
  const revisions: Revision[] = newest.slice(0, REVISIONS_SHOWN).map((d) => ({
    id: d.id,
    title: d.title ?? d.id,
    status: d.status ?? 'accepted',
    dateLabel: formatDecisionDate(d.date, now),
    supersedes: d.supersedes ?? [],
  }));

  const cutoff = new Date(now.getTime() - RECENT_DAYS * 86_400_000).toISOString().slice(0, 10);
  const issues = data?.issues ?? [];

  return {
    ...meta,
    counts: {
      open: live.filter((t) => t.status === 'open').length,
      doing: live.filter((t) => t.status === 'doing').length,
      blocked: notices.filter((n) => n.heldBy.length > 0).length,
    },
    check: {
      errors: issues.filter((i) => i.level === 'error').length,
      warnings: issues.filter((i) => i.level === 'warning').length,
    },
    issues,
    latestRev: newest[0]?.id ?? null,
    revisions,
    notices: shownNotices(notices),
    noticeTotal: notices.length,
    snapshot: Object.fromEntries(
      [...decisions, ...tickets].map((d) => [d.id, d.status ?? '']),
    ),
    closedTitles: Object.fromEntries(
      tickets.filter((t) => FINISHED.has(t.status ?? '')).map((t) => [t.id, t.title ?? t.id]),
    ),
    // A month or a year is too vague to call recent (D-0022).
    recent: decisions.filter((d) => d.date && DAY.test(d.date) && d.date >= cutoff).map((d) => d.id),
  };
}
