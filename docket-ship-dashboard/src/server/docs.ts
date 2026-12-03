// Normalises export headers into the register's docs. Pure: tested directly.
import type { Doc, DocType, Priority } from '../lib/overview-types';
import { formatDecisionDate } from './sheet';

/** A doc as the export prints it: every header key, plus path and cites. */
export type RawDoc = Record<string, unknown> & { id: string; type: string };

const TYPES = new Set<DocType>(['spec', 'decision', 'ticket']);
const PRIORITIES = new Set<Priority>(['urgent', 'high', 'normal', 'low']);

function list(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((x): x is string => typeof x === 'string');
  return typeof value === 'string' && value ? [value] : [];
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

export interface FileLink {
  /** e.g. https://github.com/org/repo */
  webUrl?: string;
  /** A template with {branch} and {path}; overrides webUrl's GitHub-style link. */
  fileUrl?: string;
  branch: string | null;
}

export function fileUrlFor(link: FileLink, docPath: string): string | null {
  const branch = link.branch && link.branch !== 'HEAD' ? link.branch : 'HEAD';
  const encodedPath = docPath.split('/').map(encodeURIComponent).join('/');
  if (link.fileUrl) {
    return link.fileUrl.replaceAll('{branch}', encodeURIComponent(branch)).replaceAll('{path}', encodedPath);
  }
  if (link.webUrl) {
    return `${link.webUrl.replace(/\/+$/, '')}/blob/${encodeURIComponent(branch)}/${encodedPath}`;
  }
  return null;
}

export function normalizeDocs(repo: string, raw: RawDoc[], link: FileLink, now: Date): Doc[] {
  return raw
    .filter((d): d is RawDoc & { type: DocType } => TYPES.has(d.type as DocType))
    .map((d) => {
      const priority = text(d.priority);
      const path = text(d.path) ?? '';
      const date = text(d.date);
      return {
        repo,
        id: d.id,
        type: d.type,
        title: text(d.title) ?? d.id,
        status: text(d.status) ?? '',
        summary: text(d.summary),
        date,
        dateLabel: d.type === 'decision' ? formatDecisionDate(date, now) : null,
        recorded: text(d.recorded),
        recordedLabel: d.type === 'decision' && text(d.recorded) ? formatDecisionDate(text(d.recorded), now) : null,
        supersedes: list(d.supersedes),
        supersededBy: text(d.superseded_by),
        affects: list(d.affects),
        tickets: list(d.tickets),
        specs: list(d.specs),
        decisions: list(d.decisions),
        blockedBy: list(d.blocked_by),
        assignee: text(d.assignee),
        priority: priority && PRIORITIES.has(priority as Priority) ? (priority as Priority) : 'normal',
        labels: list(d.labels),
        cites: list(d.cites),
        path,
        fileUrl: path ? fileUrlFor(link, path) : null,
      };
    });
}
