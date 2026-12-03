import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { diskSource, exportCheckout, ExportError, exportFiles, insideRoot, memorySource } from './export-core';

const SPEC = `---
id: widget
type: spec
title: Widget
status: active
summary: A widget.
---

# Widget

It cites a decision that is not there [D-0099].
`;

/** A small project: its config and one spec with a broken citation. */
const PROJECT: Record<string, string> = {
  'docket-ship.cfg': 'docs: docs\ncode: []\n',
  'docs/spec/widget.md': SPEC,
};

const inMemory = (files: Record<string, string>) =>
  memorySource(new Map(Object.entries(files).map(([p, text]) => [p, Buffer.from(text)])));

function writeTree(root: string, files: Record<string, string>): void {
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
    writeFileSync(path.join(root, p), text);
  }
}

describe('insideRoot', () => {
  it('resolves .. inside the root and refuses what leaves it', () => {
    expect(insideRoot('')).toBe('');
    expect(insideRoot('./docs//spec/')).toBe('docs/spec');
    expect(insideRoot('docs/spec/../../src/x.ts')).toBe('src/x.ts');
    expect(insideRoot('../x')).toBeNull();
    expect(insideRoot('docs/../../x')).toBeNull();
    expect(insideRoot('/etc/hosts')).toBeNull();
    expect(insideRoot('\\\\server\\share')).toBeNull();
    expect(insideRoot('C:/Windows')).toBeNull();
  });
});

describe('memorySource', () => {
  it('exports a repo held in memory', () => {
    const data = exportFiles(inMemory(PROJECT));
    expect(data.docs.map((d) => d.id)).toEqual(['widget']);
    expect(data.issues).toContainEqual(expect.objectContaining({ path: 'docs/spec/widget.md', level: 'error' }));
  });

  it('lists folders that follow from file paths', () => {
    const src = inMemory(PROJECT);
    expect(src.isDir('docs')).toBe(true);
    expect(src.list('docs')).toEqual([{ name: 'spec', dir: true, size: 0 }]);
    expect(src.list('docs/spec')).toEqual([{ name: 'widget.md', dir: false, size: SPEC.length }]);
    expect(src.list('docs/spec/widget.md')).toBeNull();
    expect(src.exists('docs/spec/../../docket-ship.cfg')).toBe(true);
    expect(src.exists('docs/../../docket-ship.cfg')).toBe(false);
    expect(src.read('/docket-ship.cfg')).toBeNull();
  });

  it('says when the repo has no docket-ship.cfg', () => {
    expect(() => exportFiles(inMemory({ 'README.md': '# Hi\n' }))).toThrow(ExportError);
    expect(() => exportFiles(inMemory({ 'README.md': '# Hi\n' }))).toThrow('no docket-ship.cfg at its root');
  });
});

describe('diskSource', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'export-core-'));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('exports the same as the repo held in memory', () => {
    writeTree(path.join(dir, 'repo'), PROJECT);
    expect(exportFiles(diskSource(path.join(dir, 'repo')))).toEqual(exportFiles(inMemory(PROJECT)));
  });

  it('finds the project root at or above the checkout path', () => {
    writeTree(path.join(dir, 'repo'), PROJECT);
    expect(exportCheckout(path.join(dir, 'repo', 'docs', 'spec')).docs).toHaveLength(1);
  });

  it('refuses paths outside the root', () => {
    writeTree(dir, { 'secret.txt': 'no', 'repo/docket-ship.cfg': 'docs: docs\n' });
    const src = diskSource(path.join(dir, 'repo'));
    expect(src.read('../secret.txt')).toBeNull();
    expect(src.exists('../secret.txt')).toBe(false);
    expect(src.read(path.join(dir, 'secret.txt'))).toBeNull();
    expect(src.list('..')).toBeNull();
    expect(src.read('docket-ship.cfg')?.toString()).toBe('docs: docs\n');
  });

  it('refuses links that point outside the root', (ctx) => {
    writeTree(dir, { 'secret/key.txt': 'no', 'repo/docket-ship.cfg': 'docs: docs\n' });
    try {
      symlinkSync(path.join(dir, 'secret'), path.join(dir, 'repo', 'out'), 'junction');
    } catch {
      ctx.skip(); // links need a privilege on some systems
    }
    const src = diskSource(path.join(dir, 'repo'));
    expect(src.exists('out')).toBe(false);
    expect(src.read('out/key.txt')).toBeNull();
    expect(src.list('')!.map((e) => e.name)).toEqual(['docket-ship.cfg']);
  });
});
