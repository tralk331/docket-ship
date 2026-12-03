import { describe, expect, it } from 'vitest';

import { outputFile, pagePaths } from './pages.mjs';

describe('pagePaths', () => {
  it('maps route files to URLs', () => {
    const { pages, dynamic } = pagePaths([
      'index.tsx',
      '[...404].tsx',
      'docs/getting-started.tsx',
      'docs/index.tsx',
      '(marketing)/about.tsx',
      'helpers.ts',
    ]);
    expect(pages).toEqual(['/', '/about', '/docs', '/docs/getting-started']);
    expect(dynamic).toEqual([]);
  });

  it('skips layouts and reports pages with parameters', () => {
    const { pages, dynamic } = pagePaths(['users.tsx', 'users/index.tsx', 'users/[id].tsx']);
    expect(pages).toEqual(['/users']);
    expect(dynamic).toEqual(['users/[id].tsx']);
  });
});

describe('outputFile', () => {
  it('writes each page as a folder index', () => {
    expect(outputFile('/')).toBe('index.html');
    expect(outputFile('/docs/getting-started')).toBe('docs/getting-started/index.html');
  });
});
