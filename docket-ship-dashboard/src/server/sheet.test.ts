import { describe, expect, it } from 'vitest';

import { buildSheet, formatDecisionDate, type ExportDoc } from './sheet';

const meta = { name: 'demo', branch: 'main', commit: 'abc1234', readLabel: '18:04', failure: null };
const now = new Date('2026-12-02T18:00:00Z');

function ticket(id: string, status: string, extra: Partial<ExportDoc> = {}): ExportDoc {
  return { id, type: 'ticket', title: `Ticket ${id}`, status, blocked_by: [], ...extra };
}
function decision(id: string, date: string, extra: Partial<ExportDoc> = {}): ExportDoc {
  return { id, type: 'decision', title: `Decision ${id}`, status: 'accepted', date, supersedes: [], ...extra };
}

describe('buildSheet', () => {
  it('counts open, doing and blocked, ignoring finished blockers', () => {
    const sheet = buildSheet(
      meta,
      {
        format: 1,
        issues: [],
        docs: [
          ticket('T-0001', 'done'),
          ticket('T-0002', 'open', { blocked_by: ['T-0001'] }),
          ticket('T-0003', 'open', { blocked_by: ['T-0002'] }),
          ticket('T-0004', 'doing'),
          ticket('T-0005', 'dropped'),
        ],
      },
      now,
    );
    expect(sheet.counts).toEqual({ open: 2, doing: 1, blocked: 1 });
    expect(sheet.notices.find((n) => n.id === 'T-0003')?.heldBy).toEqual(['T-0002']);
    expect(sheet.notices.find((n) => n.id === 'T-0002')?.heldBy).toEqual([]);
    expect(sheet.closedTitles).toEqual({ 'T-0001': 'Ticket T-0001', 'T-0005': 'Ticket T-0005' });
  });

  it('orders notices doing first, then priority, then id, and keeps the first five', () => {
    const sheet = buildSheet(
      meta,
      {
        format: 1,
        issues: [],
        docs: [
          ticket('T-0001', 'open'),
          ticket('T-0002', 'open', { priority: 'low' }),
          ticket('T-0003', 'open', { priority: 'urgent' }),
          ticket('T-0004', 'doing'),
          ticket('T-0005', 'open', { priority: 'high' }),
          ticket('T-0006', 'open'),
        ],
      },
      now,
    );
    expect(sheet.notices.map((n) => n.id)).toEqual(['T-0004', 'T-0003', 'T-0005', 'T-0001', 'T-0006']);
    expect(sheet.noticeTotal).toBe(6);
  });

  it('always shows held tickets, even past the first five', () => {
    const docs = [1, 2, 3, 4, 5, 6, 7].map((i) => ticket(`T-000${i}`, 'open'));
    docs[6] = ticket('T-0007', 'open', { blocked_by: ['T-0001'] });
    const sheet = buildSheet(meta, { format: 1, issues: [], docs }, now);
    expect(sheet.notices.map((n) => n.id)).toEqual(['T-0001', 'T-0002', 'T-0003', 'T-0004', 'T-0005', 'T-0007']);
    expect(sheet.noticeTotal).toBe(7);
  });

  it('shows the open ticket holding a shown held ticket', () => {
    const docs = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ticket(`T-000${i}`, 'open'));
    docs[7] = ticket('T-0008', 'open', { blocked_by: ['T-0006'] });
    const sheet = buildSheet(meta, { format: 1, issues: [], docs }, now);
    expect(sheet.notices.map((n) => n.id)).toEqual(['T-0001', 'T-0002', 'T-0003', 'T-0004', 'T-0005', 'T-0006', 'T-0008']);
  });

  it('lists the newest decisions and the ones dated in the last 7 days', () => {
    const sheet = buildSheet(
      meta,
      {
        format: 1,
        issues: [{ path: 'docs/x.md', line: 3, level: 'warning', message: 'w' }],
        docs: [
          decision('D-0001', '2026-11-12'),
          decision('D-0002', '2026-11-19'),
          decision('D-0003', '2026-11-19', { supersedes: ['D-0001'] }),
          decision('D-0004', '2026-11-30'),
        ],
      },
      now,
    );
    expect(sheet.revisions.map((r) => r.id)).toEqual(['D-0004', 'D-0003', 'D-0002']);
    expect(sheet.revisions[1]).toMatchObject({ dateLabel: '19 Nov', supersedes: ['D-0001'] });
    expect(sheet.latestRev).toBe('D-0004');
    expect(sheet.recent).toEqual(['D-0004']);
    expect(sheet.check).toEqual({ errors: 0, warnings: 1 });
  });

  it('counts only decisions dated to a recent day as recent (D-0022)', () => {
    const sheet = buildSheet(
      meta,
      {
        format: 1,
        issues: [],
        docs: [
          decision('D-0001', '2026-12', { recorded: '2026-12-01' }),
          decision('D-0002', '2026', { recorded: '2026-12-01' }),
          decision('D-0003', '2026-12-01'),
          { id: 'D-0004', type: 'decision', title: 'Undated', status: 'accepted', date: null, recorded: '2026-12-01' },
        ],
      },
      now,
    );
    expect(sheet.recent).toEqual(['D-0003']);
    // Newest first: a day before its month, then the year, undated last.
    expect(sheet.revisions.map((r) => r.id)).toEqual(['D-0003', 'D-0001', 'D-0002']);
  });

  it('builds an empty sheet when nothing has been read', () => {
    const sheet = buildSheet({ ...meta, readLabel: null }, null, now);
    expect(sheet.counts).toEqual({ open: 0, doing: 0, blocked: 0 });
    expect(sheet.latestRev).toBeNull();
  });
});

describe('formatDecisionDate', () => {
  it('shows a date as precisely as it is known', () => {
    expect(formatDecisionDate('2026-11-12', now)).toBe('12 Nov');
    expect(formatDecisionDate('2025-11-12', now)).toBe('12 Nov 2025');
    expect(formatDecisionDate('2026-09', now)).toBe('Sept');
    expect(formatDecisionDate('2025-09', now)).toBe('Sept 2025');
    expect(formatDecisionDate('2026', now)).toBe('2026');
    expect(formatDecisionDate('', now)).toBe('undated');
    expect(formatDecisionDate(null, now)).toBe('undated');
  });
});
