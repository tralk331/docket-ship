import { describe, expect, it } from 'vitest';

import { fileUrlFor, normalizeDocs } from './docs';

const now = new Date('2026-12-02T12:00:00Z');

describe('fileUrlFor', () => {
  it('builds a GitHub-style link from webUrl and the branch', () => {
    expect(fileUrlFor({ webUrl: 'https://github.com/org/repo/', branch: 'main' }, 'docs/work/T 1.md')).toBe(
      'https://github.com/org/repo/blob/main/docs/work/T%201.md',
    );
  });

  it('fills a fileUrl template, and falls back to HEAD without a branch', () => {
    expect(
      fileUrlFor({ fileUrl: 'https://git.example/r/src/{branch}/{path}', branch: null }, 'docs/spec/a.md'),
    ).toBe('https://git.example/r/src/HEAD/docs/spec/a.md');
  });

  it('gives no link when the repo has no web URL', () => {
    expect(fileUrlFor({ branch: 'main' }, 'docs/spec/a.md')).toBeNull();
  });
});

describe('normalizeDocs', () => {
  it('keeps specs, decisions and tickets and fills every field', () => {
    const docs = normalizeDocs(
      'app',
      [
        { id: 'CONVENTIONS', type: 'conventions', path: 'docs/CONVENTIONS.md' },
        {
          id: 'D-0002',
          type: 'decision',
          title: 'Use X',
          status: 'accepted',
          date: '2026-11-30',
          supersedes: 'D-0001',
          affects: ['orders'],
          path: 'docs/decisions/D-0002.md',
          cites: [],
        },
        {
          id: 'T-0001',
          type: 'ticket',
          title: 'Do it',
          status: 'open',
          priority: 'whenever',
          blocked_by: ['T-0002'],
          labels: ['ui', 3],
          assignee: '  ',
          path: '',
        },
      ],
      { webUrl: 'https://github.com/org/app', branch: 'main' },
      now,
    );
    expect(docs.map((d) => d.id)).toEqual(['D-0002', 'T-0001']);
    const [decision, ticket] = docs;
    expect(decision).toMatchObject({
      supersedes: ['D-0001'],
      affects: ['orders'],
      dateLabel: expect.any(String),
      fileUrl: 'https://github.com/org/app/blob/main/docs/decisions/D-0002.md',
    });
    expect(ticket).toMatchObject({
      priority: 'normal',
      blockedBy: ['T-0002'],
      labels: ['ui'],
      assignee: null,
      dateLabel: null,
      fileUrl: null,
    });
  });
});
