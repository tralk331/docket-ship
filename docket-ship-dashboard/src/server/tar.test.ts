import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

import { safeRelative, TarError, unpackTarGz } from './tar';

// A minimal ustar writer for building test archives.
function header(name: string, size: number, type: string, linkname = ''): Buffer {
  const h = Buffer.alloc(512);
  h.write(name, 0, 100, 'utf8');
  h.write('0000644\0', 100);
  h.write('0000000\0', 108);
  h.write('0000000\0', 116);
  h.write(size.toString(8).padStart(11, '0') + '\0', 124);
  h.write('00000000000\0', 136);
  h.write(type, 156);
  h.write(linkname, 157, 100, 'utf8');
  h.write('ustar\0', 257);
  h.write('00', 263);
  h.fill(' ', 148, 156);
  let sum = 0;
  for (const b of h) sum += b;
  h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
  return h;
}

function entry(name: string, body = '', type = '0', linkname = ''): Buffer {
  const data = Buffer.from(body);
  const pad = Buffer.alloc((512 - (data.length % 512)) % 512);
  return Buffer.concat([header(name, data.length, type, linkname), data, pad]);
}

function pax(records: Record<string, string>): Buffer {
  const lines = Object.entries(records).map(([k, v]) => {
    const body = ` ${k}=${v}\n`;
    let len = body.length + 1;
    while (`${len}${body}`.length !== len) len = `${len}${body}`.length;
    return `${len}${body}`;
  });
  return entry('pax', lines.join(''), 'x');
}

const archive = (...entries: Buffer[]) => gzipSync(Buffer.concat([...entries, Buffer.alloc(1024)]));

const names = (files: Map<string, Buffer>) => [...files.keys()].sort();

describe('unpackTarGz', () => {
  it('keeps files below the top folder', () => {
    const gz = archive(
      entry('pax_global_header', '52 comment=0123456789abcdef0123456789abcdef01234567\n', 'g'),
      entry('org-repo-abc123/', '', '5'),
      entry('org-repo-abc123/docket-ship.cfg', 'docs: docs\n'),
      entry('org-repo-abc123/docs/spec/a.md', '# A\n'),
    );
    const files = unpackTarGz(gz);
    expect(names(files)).toEqual(['docket-ship.cfg', 'docs/spec/a.md']);
    expect(files.get('docs/spec/a.md')!.toString('utf8')).toBe('# A\n');
  });

  it('takes long names from pax headers', () => {
    const long = `org-repo-abc/${'d'.repeat(120)}/file.md`;
    const files = unpackTarGz(archive(pax({ path: long }), entry('ignored-short-name', 'x')));
    expect(names(files)).toEqual([`${'d'.repeat(120)}/file.md`]);
  });

  it('skips links and paths that leave the folder', () => {
    const gz = archive(
      entry('top/link.md', '', '2', '/etc/passwd'),
      entry('top/hard.md', '', '1', 'top/../../outside'),
      entry('top/../../escape.md', 'no'),
      entry('/abs/file.md', 'no'),
      entry('top/c:/drive.md', 'no'),
      entry('top/ok.md', 'yes'),
    );
    expect(names(unpackTarGz(gz))).toEqual(['ok.md']);
  });

  it('stops at the file limit', () => {
    const gz = archive(entry('t/a', '1'), entry('t/b', '2'), entry('t/c', '3'));
    expect(() => unpackTarGz(gz, { maxBytes: 1 << 20, maxFiles: 2 })).toThrow(TarError);
  });

  it('refuses an archive that unpacks too large', () => {
    const gz = archive(entry('t/big', 'x'.repeat(10_000)));
    expect(() => unpackTarGz(gz, { maxBytes: 4096, maxFiles: 10 })).toThrow('too large');
  });

  it('refuses data that is not gzip', () => {
    expect(() => unpackTarGz(Buffer.from('plain'))).toThrow(TarError);
  });
});

describe('safeRelative', () => {
  it('strips the top folder and rejects climbing', () => {
    expect(safeRelative('top/a/b.md')).toBe('a/b.md');
    expect(safeRelative('top/')).toBeNull();
    expect(safeRelative('top/a/../../b')).toBeNull();
    expect(safeRelative('top\\..\\b')).toBeNull();
  });
});
