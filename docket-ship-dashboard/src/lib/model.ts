// Derivations over the register shared by the views. Pure: tested directly.
import type { Doc, Priority, Register, Repo } from './overview-types';

export const PRIORITY_RANK: Record<Priority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
export const LIVE_TICKET = new Set(['open', 'doing']);
const FINISHED_TICKET = new Set(['done', 'dropped']);

export const isLive = (d: Doc) => d.type === 'ticket' && LIVE_TICKET.has(d.status);

export function docIndex(repo: Repo): Map<string, Doc> {
  return new Map(repo.docs.map((d) => [d.id, d]));
}

/** Blockers of a ticket that are not done or dropped; a missing id counts as unfinished. */
export function heldBy(ticket: Doc, index: Map<string, Doc>): string[] {
  return ticket.blockedBy.filter((id) => !FINISHED_TICKET.has(index.get(id)?.status ?? ''));
}

export interface Hold {
  id: string;
  /** null when the blocker is not in the repo. */
  title: string | null;
  status: string | null;
  /** What that blocker itself waits on, outermost first: a chain, not a tree. */
  waitsOn: string[];
}

/** Each unfinished blocker of a ticket, with the chain of what it waits on in turn. */
export function holds(ticket: Doc, index: Map<string, Doc>): Hold[] {
  return heldBy(ticket, index).map((id) => {
    const blocker = index.get(id);
    const waitsOn: string[] = [];
    const seen = new Set([ticket.id, id]);
    let next = blocker ? heldBy(blocker, index)[0] : undefined;
    while (next && !seen.has(next)) {
      waitsOn.push(next);
      seen.add(next);
      const d = index.get(next);
      next = d ? heldBy(d, index)[0] : undefined;
    }
    return { id, title: blocker?.title ?? null, status: blocker?.status ?? null, waitsOn };
  });
}

/** Priority first, then doing before open, then project, then id. */
export function byPriority(a: Doc, b: Doc): number {
  return (
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
    Number(b.status === 'doing') - Number(a.status === 'doing') ||
    a.repo.localeCompare(b.repo) ||
    a.id.localeCompare(b.id)
  );
}

/** The index's order within one project: doing first, then priority, then id. */
export function byIndexOrder(a: Doc, b: Doc): number {
  return (
    Number(b.status === 'doing') - Number(a.status === 'doing') ||
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
    a.id.localeCompare(b.id)
  );
}

/** Newest first: by date, then by id, undated last. */
export function byNewest(a: Doc, b: Doc): number {
  const da = a.date ?? '';
  const db = b.date ?? '';
  if (da !== db) return da < db ? 1 : -1;
  return b.id.localeCompare(a.id) || a.repo.localeCompare(b.repo);
}

export interface TicketFilters {
  project?: string;
  status?: string;
  spec?: string;
  assignee?: string;
  priority?: string;
  label?: string;
}

export const UNASSIGNED = '-';

export function matchTicket(t: Doc, f: TicketFilters): boolean {
  if (f.project && t.repo !== f.project) return false;
  if (f.status && t.status !== f.status) return false;
  if (f.spec && !t.specs.includes(f.spec)) return false;
  if (f.assignee) {
    if (f.assignee === UNASSIGNED ? t.assignee !== null : t.assignee !== f.assignee) return false;
  }
  if (f.priority && t.priority !== f.priority) return false;
  if (f.label && !t.labels.includes(f.label)) return false;
  return true;
}

/** Every open or doing ticket across projects. */
export function liveTickets(register: Register): Doc[] {
  return register.repos.flatMap((r) => r.docs.filter(isLive));
}

/** Distinct values for the ticket filters, sorted. */
export function ticketFacets(tickets: Doc[]) {
  const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b));
  return {
    specs: uniq(tickets.flatMap((t) => t.specs)),
    assignees: uniq(tickets.flatMap((t) => (t.assignee ? [t.assignee] : []))),
    labels: uniq(tickets.flatMap((t) => t.labels)),
    hasUnassigned: tickets.some((t) => !t.assignee),
  };
}

export interface RepoCounts {
  open: number;
  doing: number;
  blocked: number;
  errors: number;
  warnings: number;
  specs: number;
  decisions: number;
  latestRev: string | null;
}

export function repoCounts(repo: Repo): RepoCounts {
  const index = docIndex(repo);
  const live = repo.docs.filter(isLive);
  const decisions = repo.docs.filter((d) => d.type === 'decision');
  return {
    open: live.filter((t) => t.status === 'open').length,
    doing: live.filter((t) => t.status === 'doing').length,
    blocked: live.filter((t) => heldBy(t, index).length > 0).length,
    errors: repo.issues.filter((i) => i.level === 'error').length,
    warnings: repo.issues.filter((i) => i.level === 'warning').length,
    specs: repo.docs.filter((d) => d.type === 'spec').length,
    decisions: decisions.length,
    latestRev: [...decisions].sort(byNewest)[0]?.id ?? null,
  };
}

/** Docs in the same repo that point at this one, by relation. */
export function reverseLinks(doc: Doc, repo: Repo) {
  const others = repo.docs.filter((d) => d.id !== doc.id);
  return {
    /** Tickets this ticket holds up. */
    blocks: others.filter((d) => d.blockedBy.includes(doc.id)),
    /** Tickets implementing this spec. */
    implementedBy: others.filter((d) => d.type === 'ticket' && d.specs.includes(doc.id)),
    /** Decisions affecting this spec. */
    affectedBy: others.filter((d) => d.type === 'decision' && d.affects.includes(doc.id)),
    /** Tickets following this decision. */
    followedBy: others.filter((d) => d.type === 'ticket' && d.decisions.includes(doc.id)),
    citedBy: others.filter((d) => d.cites.includes(doc.id)),
  };
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** The repo a route param names, whether or not the router decoded it. */
export function findRepo(repos: Repo[], param: string | undefined): Repo | undefined {
  if (!param) return undefined;
  return repos.find((r) => r.name === param) ?? repos.find((r) => r.name === safeDecode(param));
}

/** The doc a route param names, whether or not the router decoded it. */
export function findDoc(repo: Repo, param: string | undefined): Doc | undefined {
  if (!param) return undefined;
  return repo.docs.find((d) => d.id === param) ?? repo.docs.find((d) => d.id === safeDecode(param));
}
