#!/usr/bin/env node
// Builds the docket-ship core for the dashboard (D-0017, D-0020): compiles
// cli/crates/wasm to WebAssembly with cargo, generates its bindings with
// wasm-bindgen, and embeds the module's bytes in a JavaScript file, so the
// server bundle carries the core with no file to find at runtime. Writes only
// src/server/wasm/, which git ignores.
//
// The wasm-bindgen CLI must be the version cli/Cargo.lock pins. On Vercel (or
// with --install) the script first installs Rust with the wasm target and
// downloads that wasm-bindgen; elsewhere it expects them installed.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dashboard = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.resolve(dashboard, '../cli');
const out = path.join(dashboard, 'src/server/wasm');
const TARGET = 'wasm32-unknown-unknown';
const isWindows = process.platform === 'win32';
const exe = (name) => (isWindows ? `${name}.exe` : name);
const cargoBin = path.join(process.env.CARGO_HOME || path.join(homedir(), '.cargo'), 'bin');
const install = process.argv.includes('--install') || Boolean(process.env.VERCEL);

function fail(message) {
  console.error(`build-wasm: ${message}`);
  process.exit(1);
}

/** Runs a command, inheriting output; returns its exit status (null when it could not start). */
function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', ...opts });
  return r.error ? null : r.status;
}

/** stdout of a command, or null when it could not start or failed. */
function output(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  return r.error || r.status !== 0 ? null : r.stdout.trim();
}

/** A tool on PATH, else in Cargo's bin folder, else null. */
function tool(name) {
  if (output(name, ['--version']) !== null) return name;
  const inCargo = path.join(cargoBin, exe(name));
  return existsSync(inCargo) ? inCargo : null;
}

function pinnedBindgen() {
  const lock = readFileSync(path.join(cli, 'Cargo.lock'), 'utf8');
  const m = /\[\[package\]\]\r?\nname = "wasm-bindgen"\r?\nversion = "([^"]+)"/.exec(lock);
  if (!m) fail('cli/Cargo.lock names no wasm-bindgen version.');
  return m[1];
}

function installRust() {
  if (!tool('rustup')) {
    console.log('build-wasm: installing Rust (minimal profile)');
    const status = run('sh', ['-c', "curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal --no-modify-path"]);
    if (status !== 0) fail('installing Rust failed.');
  }
  if (run(tool('rustup'), ['target', 'add', TARGET]) !== 0) fail(`adding the ${TARGET} target failed.`);
}

/** Downloads the prebuilt wasm-bindgen CLI into node_modules/.cache, which Vercel's build cache may keep. */
function installBindgen(version) {
  if (process.platform !== 'linux' || process.arch !== 'x64') {
    fail(`--install downloads wasm-bindgen for Linux x64 only; run: cargo install wasm-bindgen-cli --version ${version}`);
  }
  const dir = path.join(dashboard, 'node_modules/.cache/wasm-bindgen', version);
  const bin = path.join(dir, 'wasm-bindgen');
  if (!existsSync(bin)) {
    const name = `wasm-bindgen-${version}-x86_64-unknown-linux-musl`;
    const url = `https://github.com/wasm-bindgen/wasm-bindgen/releases/download/${version}/${name}.tar.gz`;
    console.log(`build-wasm: downloading ${url}`);
    mkdirSync(dir, { recursive: true });
    const status = run('sh', ['-c', `curl -sSfL "$1" | tar -xz -C "$2" --strip-components=1 "$3/wasm-bindgen"`, 'sh', url, dir, name]);
    if (status !== 0 || !existsSync(bin)) fail(`downloading wasm-bindgen ${version} failed.`);
  }
  return bin;
}

const version = pinnedBindgen();
let bindgen;
if (install) {
  installRust();
  bindgen = installBindgen(version);
} else {
  bindgen = tool('wasm-bindgen');
}

const cargo = tool('cargo');
if (!cargo) fail(`cargo was not found. Install Rust (https://rustup.rs), then: rustup target add ${TARGET}`);
if (!bindgen) fail(`wasm-bindgen was not found. Install it with: cargo install wasm-bindgen-cli --version ${version}`);
const found = output(bindgen, ['--version']);
if (found !== `wasm-bindgen ${version}`) {
  fail(`cli/Cargo.lock pins wasm-bindgen ${version}, but ${bindgen} is ${found ?? 'not runnable'}. Run: cargo install wasm-bindgen-cli --version ${version}`);
}

const built = run(cargo, ['build', '--release', '--locked', '--target', TARGET, '-p', 'docket-ship-wasm', '--manifest-path', path.join(cli, 'Cargo.toml')]);
if (built !== 0) fail(`cargo could not build docket-ship-wasm. Is the ${TARGET} target installed? Run: rustup target add ${TARGET}`);

rmSync(out, { recursive: true, force: true });
const wasm = path.join(cli, 'target', TARGET, 'release', 'docket_ship_wasm.wasm');
if (run(bindgen, [wasm, '--target', 'web', '--out-dir', out]) !== 0) fail('wasm-bindgen failed.');

// The bytes travel inside the server bundle; the loose .wasm is not needed.
const bg = path.join(out, 'docket_ship_wasm_bg.wasm');
const base64 = readFileSync(bg).toString('base64');
rmSync(bg);
rmSync(path.join(out, 'docket_ship_wasm_bg.wasm.d.ts'), { force: true });
writeFileSync(path.join(out, 'module.js'), `// Generated by scripts/build-wasm.mjs. Do not edit.\nexport default ${JSON.stringify(base64)};\n`);
writeFileSync(path.join(out, 'module.d.ts'), '/** The WebAssembly module, base64-encoded. */\ndeclare const module: string;\nexport default module;\n');
console.log(`build-wasm: wrote ${path.relative(dashboard, out)} (${Math.round((base64.length * 3) / 4 / 1024)} KiB module)`);
