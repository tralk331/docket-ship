import { describe, expect, it } from 'vitest';

import { changedKeys, numberInOrder, type Tracked } from './changes';
import { docHref, ticketsHref } from './links';
import {
  byNewest,
  byPriority,
  docIndex,
  findDoc,
  findRepo,
  holds,
  matchTicket,
  repoCounts,
  reverseLinks,
  ticketFacets,
  UNASSIGNED,
} from './model';
import type { Doc, Repo } from './overview-types';

function doc(id: string, extra: Partial<Doc> = {}): Doc {
  const type = id.startsWith('T-') ? 'ticket' : id.startsWith('D-') ? 'decision' : 'spec';
  return {
    repo: 'app',
    id,
    type,
    title: `Title of ${id}`,
    status: type === 'ticket' ? 'open' : type === 'decision' ? 'accepted' : 'active',
    summary: null,
    date: null,
    dateLabel: null,
    recorded: null,
    recordedLabel: null,
    supersedes: [],
    supersededBy: null,
    affects: [],
    tickets: [],
    specs: [],
    decisions: [],
    blockedBy: [],
    assignee: null,
    priority: 'normal',
    labels: [],
    cites: [],
    path: '',
    fileUrl: null,
    ...extra,
  };
}

function repo(docs: Doc[], extra: Partial<Repo> = {}): Repo {
  return {
    name: 'app',
    branch: 'main',
    commit: 'abc1234',
    readLabel: '18:04',
    failure: null,
    issues: [],
    docs,
    snapshot: {},
    recent: [],
    ...extra,
  };
}

describe('holds', () => {
  it('follows the chain of unfinished blockers, skipping finished ones', () => {
    const r = repo([
      doc('T-0001', { blockedBy: ['T-0002', 'T-0005'] }),
      doc('T-0002', { blockedBy: ['T-0003'] }),
      doc('T-0003', { blockedBy: ['T-0004'] }),
      doc('T-0004', { status: 'done' }),
      doc('T-0005', { status: 'dropped' }),
    ]);
    const index = docIndex(r);
    expect(holds(index.get('T-0001')!, index)).toEqual([
      { id: 'T-0002', title: 'Title of T-0002', status: 'open', waitsOn: ['T-0003'] },
    ]);
  });

  it('keeps a missing blocker and stops at a cycle', () => {
    const r = repo([
      doc('T-0001', { blockedBy: ['T-0002', 'T-0099'] }),
      doc('T-0002', { blockedBy: ['T-0003'] }),
      doc('T-0003', { blockedBy: ['T-0002'] }),
    ]);
    const index = docIndex(r);
    expect(holds(index.get('T-0001')!, index)).toEqual([
      { id: 'T-0002', title: 'Title of T-0002', status: 'open', waitsOn: ['T-0003'] },
      { id: 'T-0099', title: null, status: null, waitsOn: [] },
    ]);
  });
});

describe('sorting', () => {
  it('sorts tickets by priority, then doing first, then project and id', () => {
    const tickets = [
      doc('T-0003'),
      doc('T-0002', { status: 'doing' }),
      doc('T-0004', { priority: 'urgent' }),
      doc('T-0001', { repo: 'zed' }),
      doc('T-0005', { priority: 'low' }),
    ];
    expect(tickets.sort(byPriority).map((t) => `${t.repo}/${t.id}`)).toEqual([
      'app/T-0004',
      'app/T-0002',
      'app/T-0003',
      'zed/T-0001',
      'app/T-0005',
    ]);
  });

  it('sorts decisions newest first, undated last', () => {
    const decisions = [
      doc('D-0001', { date: '2026-11-12' }),
      doc('D-0003'),
      doc('D-0002', { date: '2026-12-02' }),
      doc('D-0004', { date: '2026-11-12' }),
    ];
    expect(decisions.sort(byNewest).map((d) => d.id)).toEqual(['D-0002', 'D-0004', 'D-0001', 'D-0003']);
  });
});

describe('ticket filters', () => {
  const tickets = [
    doc('T-0001', { assignee: 'ana', labels: ['ui'], specs: ['orders'] }),
    doc('T-0002', { status: 'doing', priority: 'high' }),
    doc('T-0003', { repo: 'other', assignee: 'bo', specs: ['gigs'] }),
  ];

  it('matches every given filter, with "-" for unassigned', () => {
    const ids = (f: Parameters<typeof matchTicket>[1]) => tickets.filter((t) => matchTicket(t, f)).map((t) => t.id);
    expect(ids({})).toEqual(['T-0001', 'T-0002', 'T-0003']);
    expect(ids({ project: 'app' })).toEqual(['T-0001', 'T-0002']);
    expect(ids({ assignee: UNASSIGNED })).toEqual(['T-0002']);
    expect(ids({ assignee: 'bo', spec: 'gigs' })).toEqual(['T-0003']);
    expect(ids({ label: 'ui', status: 'open' })).toEqual(['T-0001']);
    expect(ids({ priority: 'high', status: 'open' })).toEqual([]);
  });

  it('lists the distinct values each filter can take', () => {
    expect(ticketFacets(tickets)).toEqual({
      specs: ['gigs', 'orders'],
      assignees: ['ana', 'bo'],
      labels: ['ui'],
      hasUnassigned: true,
    });
  });
});

describe('repoCounts and reverseLinks', () => {
  const r = repo(
    [
      doc('orders'),
      doc('D-0001', { date: '2026-11-01', affects: ['orders'] }),
      doc('D-0002', { date: '2026-12-01', supersedes: ['D-0001'] }),
      doc('T-0001', { specs: ['orders'], decisions: ['D-0002'] }),
      doc('T-0002', { status: 'doing', blockedBy: ['T-0001'], cites: ['orders'] }),
      doc('T-0003', { status: 'done', specs: ['orders'] }),
    ],
    { issues: [{ path: 'x.md', line: 1, level: 'warning', message: 'w' }] },
  );

  it('counts live tickets, held ones, check findings and the latest decision', () => {
    expect(repoCounts(r)).toEqual({
      open: 1,
      doing: 1,
      blocked: 1,
      errors: 0,
      warnings: 1,
      specs: 1,
      decisions: 2,
      latestRev: 'D-0002',
    });
  });

  it('finds the docs pointing at a doc, by relation', () => {
    const index = docIndex(r);
    const ids = (docs: Doc[]) => docs.map((d) => d.id);
    const spec = reverseLinks(index.get('orders')!, r);
    expect(ids(spec.implementedBy)).toEqual(['T-0001', 'T-0003']);
    expect(ids(spec.affectedBy)).toEqual(['D-0001']);
    expect(ids(spec.citedBy)).toEqual(['T-0002']);
    expect(ids(reverseLinks(index.get('T-0001')!, r).blocks)).toEqual(['T-0002']);
    expect(ids(reverseLinks(index.get('D-0002')!, r).followedBy)).toEqual(['T-0001']);
  });

  it('finds a repo and doc from a route param, decoded or not', () => {
    const named = repo([doc('T-0001')], { name: 'my app' });
    expect(findRepo([named], 'my app')).toBe(named);
    expect(findRepo([named], 'my%20app')).toBe(named);
    expect(findRepo([named], 'nope')).toBeUndefined();
    expect(findDoc(named, 'T-0001')?.id).toBe('T-0001');
    expect(findDoc(named, 'T-0099')).toBeUndefined();
  });
});

describe('links', () => {
  it('encodes repo names, ids and filter values', () => {
    expect(docHref('my app', 'T-0001')).toBe('/projects/my%20app/T-0001');
    expect(ticketsHref({ project: 'a&b', label: undefined, assignee: '' })).toBe('/tickets?project=a%26b');
    expect(ticketsHref()).toBe('/tickets');
  });
});

describe('changedKeys', () => {
  const tracked: Tracked[] = [
    { name: 'app', snapshot: { 'D-0001': 'accepted', 'T-0001': 'doing', 'T-0002': 'done' }, recent: ['D-0001'] },
    { name: 'new', snapshot: { 'T-0001': 'open' }, recent: [] },
  ];

  it('marks recent decisions when there is no baseline', () => {
    expect([...changedKeys(tracked, null)]).toEqual(['app/D-0001']);
  });

  it('marks live docs whose status moved, and nothing in a repo never seen', () => {
    const baseline = { app: { 'D-0001': 'accepted', 'T-0001': 'open', 'T-0002': 'open' } };
    expect([...changedKeys(tracked, baseline)]).toEqual(['app/T-0001']);
  });

  it('numbers changed keys in page order', () => {
    const delta = numberInOrder(['a/2', 'a/1', 'a/3'], new Set(['a/1', 'a/2', 'a/9']));
    expect([...delta]).toEqual([
      ['a/2', 1],
      ['a/1', 2],
    ]);
  });
});
