import type { EngineInterface, ProcessRunResult, Register } from 'claude-code'

// A doc docket-ship governs: any markdown under a docs/ folder. INDEX.md is
// generated, so editing it is not a change worth checking.
const DOC = /[\\/]docs[\\/](?:.+[\\/])?[^\\/]+\.md$/i
const GENERATED = /[\\/]INDEX\.md$/i

/** Where release `v<version>` keeps its binaries (D-0018). */
const RELEASES = 'https://github.com/tralk331/docket-ship/releases/download'

/** The binary's exit code for "no docket-ship.cfg here or above". */
const NOT_A_PROJECT = 3

/** This machine's release asset and where its verified copy is cached. */
type Target = {
  version: string
  asset: string
  cached: string
  isWindows: boolean
}

// Worked out once per load. target: undefined until then, null when no
// binary is built for this machine. binary: the one the hook runs, once found.
let target: Target | null | undefined
let binary: string | undefined

/** The release asset for an OS and CPU as `uname` names them, or undefined when none is built. */
export function assetFor(sysname: string, machine: string): string | undefined {
  const arm = /^(arm64|aarch64)$/i.test(machine)
  const x64 = /^(x86_64|amd64|x64)$/i.test(machine)
  if (!arm && !x64) return undefined
  if (sysname === 'Darwin') return `docket-ship-macos-${arm ? 'arm64' : 'x64'}`
  if (sysname === 'Linux') return `docket-ship-linux-${arm ? 'arm64' : 'x64'}`
  // Windows on ARM runs the x64 build under emulation.
  if (sysname === 'Windows_NT') return 'docket-ship-windows-x64.exe'
  return undefined
}

/** `sha256sum` output: the lowercase hex digest of each file, by name. */
export function parseChecksums(text: string): Map<string, string> {
  const sums = new Map<string, string>()
  for (const line of text.split(/\r?\n/)) {
    const [, hex, name] = /^([0-9a-f]{64}) [ *](\S+)$/i.exec(line.trim()) ?? []
    if (hex && name) sums.set(name, hex.toLowerCase())
  }
  return sums
}

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

/**
 * SHA-256 (FIPS 180-4) as lowercase hex. Written out rather than taken from
 * `crypto.subtle`, whose digest does not settle in a hooks module's
 * background work.
 */
export function sha256(bytes: Uint8Array): string {
  const blocks = Math.ceil((bytes.length + 9) / 64)
  const data = new Uint8Array(blocks * 64)
  data.set(bytes)
  data[bytes.length] = 0x80
  const view = new DataView(data.buffer)
  view.setUint32(data.length - 8, Math.floor(bytes.length / 0x20000000))
  view.setUint32(data.length - 4, (bytes.length * 8) >>> 0)
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const w = new Uint32Array(64)
  const ror = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  for (let at = 0; at < data.length; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(at + i * 4)
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15]!
      const b = w[i - 2]!
      const s0 = ror(a, 7) ^ ror(a, 18) ^ (a >>> 3)
      const s1 = ror(b, 17) ^ ror(b, 19) ^ (b >>> 10)
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0
    }
    let [a, b, c, d, e, f, g, hh] = [h[0]!, h[1]!, h[2]!, h[3]!, h[4]!, h[5]!, h[6]!, h[7]!]
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + K[i]! + w[i]!) >>> 0
      const t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
      hh = g
      g = f
      f = e
      e = (d + t1) >>> 0
      d = c
      c = b
      b = a
      a = (t1 + t2) >>> 0
    }
    h[0] = (h[0]! + a) >>> 0
    h[1] = (h[1]! + b) >>> 0
    h[2] = (h[2]! + c) >>> 0
    h[3] = (h[3]! + d) >>> 0
    h[4] = (h[4]! + e) >>> 0
    h[5] = (h[5]! + f) >>> 0
    h[6] = (h[6]! + g) >>> 0
    h[7] = (h[7]! + hh) >>> 0
  }
  return Array.from(h, x => x.toString(16).padStart(8, '0')).join('')
}

function fromBase64(base64: string): Uint8Array {
  const raw = atob(base64)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

function toBase64(bytes: Uint8Array): string {
  let raw = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    raw += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(raw)
}

function concat(pieces: readonly Uint8Array[]): Uint8Array {
  const all = new Uint8Array(pieces.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const piece of pieces) {
    all.set(piece, at)
    at += piece.length
  }
  return all
}

function log($: EngineInterface, line: string): void {
  $.ui.log(`docket-ship: ${line}`, { to: 'debug' })
}

/** The OS cache folder, as the `plugin` spec names it, or undefined when unknown. */
async function cacheFolder($: EngineInterface, sysname: string): Promise<string | undefined> {
  if (sysname === 'Windows_NT') return (await $.env.get('LOCALAPPDATA')) || undefined
  const home = (await $.env.get('HOME')) || undefined
  if (sysname === 'Darwin') return home && `${home}/Library/Caches`
  const xdg = await $.env.get('XDG_CACHE_HOME')
  return xdg?.startsWith('/') ? xdg : home && `${home}/.cache`
}

/** The OS and CPU in `uname -s` and `uname -m`'s words (`Windows_NT` on Windows), or undefined. */
async function platformOf($: EngineInterface): Promise<{ sysname: string; machine: string } | undefined> {
  if ((await $.env.get('OS')) === 'Windows_NT') {
    return { sysname: 'Windows_NT', machine: (await $.env.get('PROCESSOR_ARCHITECTURE')) ?? '' }
  }
  try {
    const uname = await $.process.run(['uname', '-sm'], { timeoutMs: 5000 })
    const [sysname, machine] = uname.stdout.trim().split(/\s+/)
    return uname.exitCode === 0 && sysname && machine ? { sysname, machine } : undefined
  } catch {
    return undefined
  }
}

async function targetOf($: EngineInterface): Promise<Target | null> {
  if (target !== undefined) return target
  const manifest = JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`)) as {
    version?: string
  }
  const platform = await platformOf($)
  const asset = platform && assetFor(platform.sysname, platform.machine)
  const cache = platform && (await cacheFolder($, platform.sysname))
  if (!platform || !manifest.version || !asset || !cache) {
    target = null
    return target
  }
  const isWindows = platform.sysname === 'Windows_NT'
  const exe = isWindows ? 'docket-ship.exe' : 'docket-ship'
  target = {
    version: manifest.version,
    asset,
    cached: [cache, 'docket-ship', manifest.version, exe].join(isWindows ? '\\' : '/'),
    isWindows,
  }
  return target
}

/**
 * Downloads this version's binary into the cache unless it is there. A
 * download whose SHA-256 differs from the plugin's checksums file is never
 * written, so the cache only ever holds verified binaries.
 */
async function fetchBinary($: EngineInterface): Promise<void> {
  const t = await targetOf($)
  if (!t || (await $.fs.exists(t.cached))) return
  const sums = await $.fs
    .read(`${$.plugin.root}/bin/checksums.sha256`)
    .then(parseChecksums)
    .catch(() => new Map<string, string>())
  const expected = sums.get(t.asset)
  if (!expected) {
    log($, `no checksum for ${t.asset} in this plugin; not downloading`)
    return
  }
  const url = `${RELEASES}/v${t.version}/${t.asset}`
  const feed = $.http.stream(url, { timeoutMs: 120_000 }, { as: 'bytes' })
  const pieces: Uint8Array[] = []
  // The stream yields the body's pieces and then returns the response.
  let step = await feed.next()
  for (; !step.done; step = await feed.next()) {
    if (step.value.base64 !== undefined) pieces.push(fromBase64(step.value.base64))
  }
  const response = step.value
  if (!response.ok) {
    log($, `download of ${url} failed: HTTP ${response.status}`)
    return
  }
  const bytes = concat(pieces)
  const actual = sha256(bytes)
  if (actual !== expected) {
    log($, `refused ${url}: its SHA-256 is ${actual}, the plugin expects ${expected}`)
    return
  }
  // Written under a name of its own, then renamed: a session that looks
  // meanwhile finds no binary rather than half of one.
  const part = `${t.cached}.${crypto.randomUUID()}.part`
  await $.fs.write(part, { base64: toBase64(bytes) })
  try {
    if (!t.isWindows) {
      const chmod = await $.process.run(['chmod', '755', part], { timeoutMs: 5000 })
      if (chmod.exitCode !== 0) throw new Error(`chmod failed: ${chmod.stderr.trim()}`)
    }
    await $.fs.rename(part, t.cached)
  } catch (error) {
    await $.fs.remove(part).catch(() => undefined)
    throw error
  }
  log($, `installed ${t.asset} ${t.version}`)
}

/**
 * The binary to run, as the launchers choose it: the verified cached copy,
 * else a `docket-ship` on PATH whose --version matches. Run directly rather
 * than through a launcher, so a file path never passes through a shell.
 */
async function binaryOf($: EngineInterface): Promise<string | undefined> {
  if (binary) return binary
  const t = await targetOf($)
  if (!t) return undefined
  if (await $.fs.exists(t.cached)) return (binary = t.cached)
  const onPath = t.isWindows ? 'docket-ship.exe' : 'docket-ship'
  let probe: ProcessRunResult
  try {
    // A launcher found on PATH answers "not here" instead of probing again.
    probe = await $.process.run([onPath, '--version'], { timeoutMs: 5000, env: { DOCKET_SHIP_PROBING: '1' } })
  } catch {
    return undefined // none on PATH
  }
  if (probe.exitCode === 0 && probe.stdout.trim() === `docket-ship ${t.version}`) return (binary = onPath)
  return undefined
}

/** The check's report for the model, or undefined when there is nothing to say. */
async function checkAfterEdit($: EngineInterface, file: string): Promise<string | undefined> {
  const exe = await binaryOf($)
  // Not ready yet (the download is running, or failed): say nothing.
  if (!exe) return undefined
  const checked = await $.process.run([exe, '--from', file, 'check', '--fix'], { timeoutMs: 20000 })
  // Clean, or not a docket-ship project: say nothing, spend no tokens.
  if (checked.exitCode === NOT_A_PROJECT) return undefined
  if (checked.exitCode === 0 && /\b0 errors, 0 warnings\b/.test(checked.stdout)) return undefined
  const stderr = checked.stderr.trim()
  return (
    `docket-ship check after editing ${file} (INDEX.md was regenerated):\n` +
    checked.stdout.trim() +
    (stderr ? `\n${stderr}` : '') +
    '\nFix the errors before finishing; warnings need a fix or a reason.'
  )
}

/**
 * The context to add to an edit's result: the check's report after any doc
 * edit with problems, else nothing. The edit already happened, so a failed
 * check must never hide its result.
 */
async function contextAfter(
  $: EngineInterface,
  existing: readonly string[] | undefined,
  file: string,
): Promise<readonly string[] | undefined> {
  if (!DOC.test(file) || GENERATED.test(file)) return undefined
  try {
    const report = await checkAfterEdit($, file)
    return report ? [...(existing ?? []), report] : undefined
  } catch (error) {
    log($, `check did not run: ${String(error)}`)
    return undefined
  }
}

export const register: Register = on => {
  // Fetch the binary in the background as the session starts (D-0018); the
  // first prompt does not wait for it.
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    void fetchBinary($).catch(error => log($, `download failed: ${String(error)}`))
    return started
  })

  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined || ran.isError) return ran
    const context = await contextAfter($, ran.context, e.file_path)
    return context ? { ...ran, context } : ran
  })

  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined || ran.isError) return ran
    const context = await contextAfter($, ran.context, e.file_path)
    return context ? { ...ran, context } : ran
  })
}
