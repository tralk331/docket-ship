import { describe, expect, it } from 'vitest';

import { computeChanges } from './changes';
import type { Overview, Sheet } from './overview-types';

function sheet(name: string, snapshot: Record<string, string>, extra: Partial<Sheet> = {}): Sheet {
  return {
    name,
    branch: null,
    commit: null,
    readLabel: '18:04',
    failure: null,
    counts: { open: 0, doing: 0, blocked: 0 },
    check: { errors: 0, warnings: 0 },
    issues: [],
    latestRev: null,
    revisions: [],
    notices: [],
    noticeTotal: 0,
    snapshot,
    closedTitles: {},
    recent: [],
    ...extra,
  };
}

const notice = (id: string, status: 'open' | 'doing' = 'open') => ({
  id,
  title: id,
  status,
  priority: 'normal' as const,
  assignee: null,
  heldBy: [],
});
const revision = (id: string) => ({ id, title: id, status: 'accepted', dateLabel: '1 Dec', supersedes: [] });

const overview = (...sheets: Sheet[]): Overview => ({
  dateLabel: 'Wednesday 2 December 2026',
  intervalMinutes: 10,
  sheets,
  configError: null,
  access: { source: 'config' },
});

describe('computeChanges', () => {
  const current = sheet(
    'demo',
    { 'D-0002': 'accepted', 'T-0001': 'doing', 'T-0002': 'open', 'T-0003': 'done' },
    {
      revisions: [revision('D-0002')],
      notices: [notice('T-0001', 'doing'), notice('T-0002')],
      closedTitles: { 'T-0003': 'Closed one' },
      recent: ['D-0002'],
    },
  );

  it('falls back to recent decisions without a baseline', () => {
    const c = computeChanges(overview(current), null);
    expect(c.mode).toBe('recent');
    expect([...c.delta]).toEqual([['demo/D-0002', 1]]);
    expect(c.closed).toEqual({});
    expect(c.hidden).toEqual({});
  });

  it('numbers new, restatused and closed entries in reading order', () => {
    const c = computeChanges(overview(current), {
      demo: { 'T-0001': 'open', 'T-0002': 'open', 'T-0003': 'doing' },
    });
    expect(c.mode).toBe('visit');
    expect([...c.delta]).toEqual([
      ['demo/D-0002', 1],
      ['demo/T-0001', 2],
      ['demo/T-0003', 3],
    ]);
    expect(c.closed.demo).toEqual([{ key: 'demo/T-0003', id: 'T-0003', title: 'Closed one' }]);
    expect(c.total).toBe(3);
  });

  it('counts changes the sheet does not list', () => {
    const wide = sheet(
      'demo',
      { 'D-0001': 'accepted', 'D-0002': 'accepted', 'T-0001': 'open', 'T-0009': 'open' },
      { revisions: [revision('D-0002')], notices: [notice('T-0001')] },
    );
    const c = computeChanges(overview(wide), { demo: { 'D-0002': 'accepted', 'T-0001': 'open' } });
    expect(c.delta.size).toBe(0);
    expect(c.hidden.demo).toEqual({ decisions: 1, tickets: 1 });
    expect(c.total).toBe(2);
  });

  it('marks nothing in a repo the browser has not seen before', () => {
    const c = computeChanges(overview(current), { other: {} });
    expect(c.total).toBe(0);
  });
});
