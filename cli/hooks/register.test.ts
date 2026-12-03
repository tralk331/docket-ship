import { describe, expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On, ProcessRunResult } from 'claude-code'

import { assetFor, parseChecksums, sha256 } from './register'

const BINARY = 'pretend this is the docket-ship binary'
const CACHED = '/home/u/.cache/docket-ship/9.9.9/docket-ship'

async function sha256Hex(text: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return Array.from(digest, b => b.toString(16).padStart(2, '0')).join('')
}

/** The file stored under `path`, whatever drive or separators the host gave it. */
function stored(w: World, path: string): string | undefined {
  for (const [key, data] of w.files) if (key.replace(/\\/g, '/').endsWith(path)) return data
  return undefined
}

type World = {
  files: Map<string, string>
  fetched: string[]
  runs: string[][]
  logs: string[]
}

/**
 * The engine beneath the plugin: a Linux x64 machine whose files are `files`
 * (paths ending in a key match it), a release server that answers `body`,
 * and programs whose results `answer` decides.
 */
function world(
  on: On,
  opts: {
    checksums?: string
    body?: string
    answer?: (argv: readonly string[]) => { exitCode: number; stdout?: string; stderr?: string } | undefined
  },
): World {
  const w: World = { files: new Map(), fetched: [], runs: [], logs: [] }
  w.files.set('/.claude-plugin/plugin.json', '{ "name": "docket-ship", "version": "9.9.9" }')
  if (opts.checksums !== undefined) w.files.set('/bin/checksums.sha256', opts.checksums)
  const find = (path: string) => [...w.files.entries()].find(([key]) => path.replace(/\\/g, '/').endsWith(key))

  on('env.get', (_, e) => ({ value: e.name === 'HOME' ? '/home/u' : undefined }))
  on('fs.read', (_, e) => {
    const hit = find(e.path)
    if (!hit) throw new Error(`ENOENT: ${e.path}`)
    return { value: hit[1] }
  })
  on('fs.exists', (_, e) => ({ value: find(e.path) !== undefined }))
  on('fs.write', (_, e) => {
    w.files.set(e.path, e.text)
    return { value: undefined }
  })
  on('fs.rename', (_, e) => {
    const data = w.files.get(e.from)
    if (data === undefined) throw new Error(`ENOENT: ${e.from}`)
    w.files.delete(e.from)
    w.files.set(e.to, data)
    return { value: undefined }
  })
  on('fs.remove', (_, e) => {
    w.files.delete(e.path)
    return { value: undefined }
  })
  on('http.fetch', (_, e) => {
    w.fetched.push(e.url)
    return { value: { status: 200, ok: true, headers: {}, text: opts.body ?? BINARY } }
  })
  on('process.run', (_, e) => {
    const a = e.argv[0] === 'uname' ? { exitCode: 0, stdout: 'Linux x86_64\n' } : opts.answer?.(e.argv)
    if (e.argv[0] !== 'uname') w.runs.push([...e.argv])
    if (!a) throw new Error(`ENOENT: ${e.argv[0]}`)
    const result: ProcessRunResult = {
      exitCode: a.exitCode,
      stdout: a.stdout ?? '',
      stderr: a.stderr ?? '',
      isStdoutTruncated: false,
      isStderrTruncated: false,
    }
    return { value: result }
  })
  on('ui.log', (_, e) => {
    w.logs.push(e.text)
    return { value: undefined }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  return w
}

describe('what the plugin downloads', () => {
  test('names one asset per built platform', () => {
    expect(assetFor('Darwin', 'arm64')).toBe('docket-ship-macos-arm64')
    expect(assetFor('Darwin', 'x86_64')).toBe('docket-ship-macos-x64')
    expect(assetFor('Linux', 'aarch64')).toBe('docket-ship-linux-arm64')
    expect(assetFor('Linux', 'x86_64')).toBe('docket-ship-linux-x64')
    expect(assetFor('Windows_NT', 'AMD64')).toBe('docket-ship-windows-x64.exe')
    expect(assetFor('Windows_NT', 'ARM64')).toBe('docket-ship-windows-x64.exe')
    expect(assetFor('Linux', 'riscv64')).toBeUndefined()
    expect(assetFor('FreeBSD', 'x86_64')).toBeUndefined()
  })

  test('hashes with SHA-256', () => {
    const utf8 = (text: string) => new TextEncoder().encode(text)
    expect(sha256(utf8(''))).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    expect(sha256(utf8('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    // Two blocks, and lengths around the 55/56/64-byte padding edges.
    expect(sha256(utf8('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'))).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    )
    expect(sha256(utf8('a'.repeat(55)))).toBe('9f4390f8d30c2dd92ec9f095b65e2b9ae9b0a925a5258e241c9f1e910f734318')
    expect(sha256(utf8('a'.repeat(56)))).toBe('b35439a4ac6f0948b6d6f9e3c6af0f5f590ce20f1bde7090ef7970686ec6738a')
    expect(sha256(utf8('a'.repeat(64)))).toBe('ffe054fe7ae0cb6dc65c3af9b61d5209f439851db43d0ba5997337df154668eb')
    expect(sha256(new Uint8Array(1_000_000).fill(0x61))).toBe(
      'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0',
    )
  })

  test('reads sha256sum output, text and binary mode', () => {
    const a = 'a'.repeat(64)
    const b = 'B'.repeat(64)
    const sums = parseChecksums(`${a}  docket-ship-linux-x64\r\n${b} *docket-ship-windows-x64.exe\nnot a line\n`)
    expect(sums.get('docket-ship-linux-x64')).toBe(a)
    expect(sums.get('docket-ship-windows-x64.exe')).toBe('b'.repeat(64))
    expect(sums.size).toBe(2)
  })
})

/**
 * Waits for the download the session start left running: each engine call is
 * a round trip, during which the background work moves on.
 */
async function settled($: Engine, done: () => boolean) {
  for (let i = 0; i < 500 && !done(); i++) await $.tool.call({ tool: 'Read', file_path: '/tick' })
}

describe('the download at session start', () => {
  test('caches a binary whose checksum matches, executable', async ($, on) => {
    const w = world(on, {
      checksums: `${await sha256Hex(BINARY)}  docket-ship-linux-x64\n`,
      answer: argv => (argv[0] === 'chmod' ? { exitCode: 0 } : undefined),
    })
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
    await settled($, () => stored(w, CACHED) !== undefined)

    expect(w.fetched).toEqual([
      'https://github.com/tralk331/docket-ship/releases/download/v9.9.9/docket-ship-linux-x64',
    ])
    expect(stored(w, CACHED)).toBe(BINARY)
    expect(w.runs.length).toBe(1)
    expect(w.runs[0]?.slice(0, 2)).toEqual(['chmod', '755'])
    expect([...w.files.keys()].some(k => k.endsWith('.part'))).toBe(false)
  })

  test('refuses a download whose checksum differs, and writes nothing', async ($, on) => {
    const w = world(on, {
      checksums: `${await sha256Hex(BINARY)}  docket-ship-linux-x64\n`,
      body: 'a tampered binary',
    })
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
    await settled($, () => w.logs.some(l => l.includes('refused')))

    expect(w.logs.some(l => l.includes('refused'))).toBe(true)
    expect(stored(w, CACHED)).toBeUndefined()
    expect([...w.files.keys()].some(k => k.replace(/\\/g, '/').includes('/.cache/'))).toBe(false)
    expect(w.runs).toEqual([])
  })

  test('downloads nothing without a checksum for this machine', async ($, on) => {
    const w = world(on, { checksums: `${'0'.repeat(64)}  docket-ship-macos-arm64\n` })
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
    await settled($, () => w.logs.length > 0)

    expect(w.fetched).toEqual([])
    expect(w.logs.some(l => l.includes('no checksum for docket-ship-linux-x64'))).toBe(true)
  })
})

describe('the check after a doc edit', () => {
  const edit = { tool: 'Edit', file_path: '/p/docs/spec/orders.md', old_string: 'a', new_string: 'b' } as const

  test('runs the cached binary and reports problems', async ($, on) => {
    const w = world(on, {
      answer: argv =>
        argv[0] === CACHED
          ? { exitCode: 1, stdout: 'docs/spec/orders.md:3: error: broken link: x.md\ndocket-ship: 1 error, 0 warnings in 1 docs\n' }
          : undefined,
    })
    w.files.set(CACHED, BINARY)
    const ran = await $.tool.call(edit)

    expect(w.runs).toEqual([[CACHED, '--from', '/p/docs/spec/orders.md', 'check', '--fix']])
    expect(ran.context?.join('\n')).toContain('broken link: x.md')
  })

  test('says nothing outside a docket-ship project', async ($, on) => {
    const w = world(on, { answer: argv => (argv[0] === CACHED ? { exitCode: 3 } : undefined) })
    w.files.set(CACHED, BINARY)
    const ran = await $.tool.call(edit)

    expect(w.runs.length).toBe(1)
    expect(ran.context).toBeUndefined()
  })

  test('uses a matching docket-ship on PATH, and only a matching one', async ($, on) => {
    const w = world(on, {
      answer: argv => (argv[0] === 'docket-ship' ? { exitCode: 0, stdout: 'docket-ship 9.9.8\n' } : undefined),
    })
    const ran = await $.tool.call(edit)

    expect(w.runs).toEqual([['docket-ship', '--version']])
    expect(ran.context).toBeUndefined()
  })

  test('leaves other files alone', async ($, on) => {
    const w = world(on, {})
    w.files.set(CACHED, BINARY)
    await $.tool.call({ ...edit, file_path: '/p/docs/INDEX.md' })
    await $.tool.call({ ...edit, file_path: '/p/src/orders.ts' })

    expect(w.runs).toEqual([])
  })
})
