// The overview's view model: what the server derives from each repo's
// `docket-ship export --json` and sends to the page. Shared by server and
// client, so it holds types only.

export type TicketStatus = 'open' | 'doing' | 'done' | 'dropped';
export type Priority = 'urgent' | 'high' | 'normal' | 'low';

export interface Issue {
  path: string;
  line: number | null;
  level: 'error' | 'warning';
  message: string;
}

export interface Revision {
  id: string;
  title: string;
  status: string;
  /** Display date, like "2 Dec". */
  dateLabel: string;
  supersedes: string[];
}

export interface Notice {
  id: string;
  title: string;
  status: TicketStatus;
  priority: Priority;
  assignee: string | null;
  /** Blockers that are not done or dropped; a missing id stays listed. */
  heldBy: string[];
}

export interface Sheet {
  /** The repo's name from the dashboard config. */
  name: string;
  branch: string | null;
  commit: string | null;
  /** When the export last succeeded, as a display label ("18:04"). */
  readLabel: string | null;
  /** Set when the latest export attempt failed. */
  failure: { at: string; message: string } | null;
  counts: { open: number; doing: number; blocked: number };
  check: { errors: number; warnings: number };
  issues: Issue[];
  /** Newest decision id, by date then id. */
  latestRev: string | null;
  revisions: Revision[];
  notices: Notice[];
  /** Open and doing tickets in total; notices holds the first few. */
  noticeTotal: number;
  /** Every decision and ticket id with its status, for change tracking. */
  snapshot: Record<string, string>;
  /** Titles of done and dropped tickets, to name what closed. */
  closedTitles: Record<string, string>;
  /** Decisions dated within the last 7 days. */
  recent: string[];
}

export interface Overview {
  dateLabel: string;
  intervalMinutes: number;
  sheets: Sheet[];
  /** Set when the dashboard config is missing or invalid. */
  configError: { path: string; message: string } | null;
}

// ── The register: every repo's docs, for the Tickets, Decisions and Project
// views and the doc detail pages.

export type DocType = 'spec' | 'decision' | 'ticket';

/** One spec, decision or ticket, normalised from its export header. */
export interface Doc {
  repo: string;
  id: string;
  type: DocType;
  title: string;
  status: string;
  summary: string | null;
  /** Decisions: the decision date (YYYY-MM-DD) and its display label. */
  date: string | null;
  dateLabel: string | null;
  supersedes: string[];
  supersededBy: string | null;
  /** Decisions: the specs they affect. */
  affects: string[];
  /** Decisions: the tickets that carry them out. */
  tickets: string[];
  /** Tickets: the specs they implement. */
  specs: string[];
  /** Tickets: the decisions they follow. */
  decisions: string[];
  blockedBy: string[];
  assignee: string | null;
  priority: Priority;
  labels: string[];
  /** Ids cited in the body. */
  cites: string[];
  path: string;
  /** The file on the repo's web host, when the config gives one. */
  fileUrl: string | null;
}

export interface Repo {
  name: string;
  branch: string | null;
  commit: string | null;
  readLabel: string | null;
  failure: { at: string; message: string } | null;
  issues: Issue[];
  docs: Doc[];
  /** Doc id → status, for change tracking. */
  snapshot: Record<string, string>;
  /** Decisions dated within the last 7 days. */
  recent: string[];
}

export interface Register {
  dateLabel: string;
  intervalMinutes: number;
  repos: Repo[];
  configError: { path: string; message: string } | null;
}
