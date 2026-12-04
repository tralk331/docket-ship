import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { included, loadPages, render, splitHeader } from './docs-plugin';

describe('the docs pages', () => {
  const { pages } = loadPages();

  it('lists every page in group order', () => {
    expect(pages.map((p) => p.slug)).toEqual([
      'getting-started',
      'doc-model',
      'plugin',
      'migrate',
      'teams',
      'ci',
      'dashboard',
      'headers',
      'commands',
      'configuration',
      'checks',
    ]);
    for (const page of pages) expect(page.description, page.slug).not.toBe('');
  });

  it('pulls the reference pages from the repo files', () => {
    const headers = pages.find((p) => p.slug === 'headers')!;
    expect(headers.html).toContain('id: orders');
    const checks = pages.find((p) => p.slug === 'checks')!;
    expect(checks.html).toMatch(/href="https:\/\/github\.com\/tralk331\/docket-ship\/blob\/main\/docs\/decisions\/D-0001-[^"]+\.md"/);
    expect(checks.html).toContain('href="https://github.com/tralk331/docket-ship/blob/main/cli/crates/core/src/check.rs"');
  });

  it('uses no em or en dashes in the site copy', () => {
    const site = path.resolve(import.meta.dirname, '..');
    const files = [
      ...pages.map((p) => ({ name: p.slug, text: p.html })),
      ...readdirSync(path.join(site, 'src/routes'), { recursive: true })
        .map(String)
        .filter((f) => f.endsWith('.tsx'))
        .map((f) => ({ name: f, text: readFileSync(path.join(site, 'src/routes', f), 'utf8') })),
    ];
    for (const { name, text } of files) expect(text, name).not.toMatch(/[–—]/);
  });
});

describe('includes', () => {
  const read = (file: string) =>
    ({
      'docs/spec/x.md': '---\nid: x\n---\n\n# X\n\nIntro, see [code](../../src/a.rs) and [D-0001].\n\n## One\n\nFirst `[D-0001]`.\n\n## Two\n\nSecond.\n',
    })[file]!;
  const decisions = new Map([['D-0001', 'docs/decisions/D-0001-a.md']]);

  it('takes a whole file without its header and title', () => {
    const text = included('docs/spec/x.md', read, decisions);
    expect(text.startsWith('Intro')).toBe(true);
    expect(text).toContain('](https://github.com/tralk331/docket-ship/blob/main/src/a.rs)');
    expect(text).toContain('[\\[D-0001\\]](https://github.com/tralk331/docket-ship/blob/main/docs/decisions/D-0001-a.md)');
    // Ids in code are examples and stay as they are.
    expect(text).toContain('`[D-0001]`');
  });

  it('takes one section', () => {
    expect(included('docs/spec/x.md#Two', read, decisions)).toBe('Second.');
  });
});

describe('render', () => {
  it('gives h2 headings ids and lists them', () => {
    const { html, sections } = render('## Set up the project\n\nText.\n');
    expect(html).toContain('<h2 id="set-up-the-project">');
    expect(sections).toEqual([{ id: 'set-up-the-project', text: 'Set up the project' }]);
  });

  it('reads the header', () => {
    expect(splitHeader('---\ntitle: A: b\n---\nbody').meta.title).toBe('A: b');
  });
});
