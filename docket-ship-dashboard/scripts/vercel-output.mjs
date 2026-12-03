#!/usr/bin/env node
// Turns `vite build`'s dist/ into Vercel's Build Output API v3 layout
// (.vercel/output), which Vercel deploys as is: dist/client as static files,
// and one Node function that runs dist/server through the listener
// dist/server/node.js exports. The function is bundled with rolldown, so it
// carries the server's packages inlined and needs no node_modules.
// `npm run vercel-build` runs it after the build; Vercel calls that script.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'rolldown';

const dashboard = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(dashboard, 'dist');
const output = path.join(dashboard, '.vercel/output');
const fn = path.join(output, 'functions/index.func');

const ENTRY = `// The Vercel function's entry, written by scripts/vercel-output.mjs.
import { createListener } from './node.js';

// Vercel serves the static files; the function renders everything else.
const listener = createListener({ static: false });

// Vercel ends TLS at its proxy and always sets x-forwarded-proto, which
// clients cannot override. The listener takes the scheme from the socket, so
// mark it as TLS: the request's origin, the OAuth callback URL and the
// same-origin check then match the browser's https:// origin.
export default function handler(req, res) {
  if (req.headers['x-forwarded-proto'] === 'https' && req.socket) {
    Object.defineProperty(req.socket, 'encrypted', { value: true, configurable: true });
  }
  return listener(req, res);
}
`;

const json = (value) => JSON.stringify(value, null, 2) + '\n';

if (!existsSync(path.join(dist, 'server/node.js'))) {
  console.error('vercel-output: dist/server/node.js is missing; run `npm run build` first.');
  process.exit(1);
}

rmSync(output, { recursive: true, force: true });

// Static files. Vercel compresses responses itself, so the build's .br and
// .gz copies are left out.
cpSync(path.join(dist, 'client'), path.join(output, 'static'), {
  recursive: true,
  filter: (src) => !/\.(br|gz)$/.test(src),
});

// The function: the entry beside node.js, bundled with everything it imports
// except Node's own modules, resolved as Node would at runtime.
const entry = path.join(dist, 'server/vercel-entry.mjs');
writeFileSync(entry, ENTRY);
try {
  await build({
    input: entry,
    platform: 'node',
    resolve: { conditionNames: ['node', 'import', 'default'] },
    logLevel: 'warn',
    output: {
      dir: fn,
      format: 'esm',
      entryFileNames: 'index.mjs',
      chunkFileNames: 'chunks/[name]-[hash].mjs',
    },
  });
} finally {
  rmSync(entry, { force: true });
}
mkdirSync(fn, { recursive: true });
writeFileSync(path.join(fn, 'package.json'), json({ type: 'module' }));
// Vercel builds with the Node version the project is set to, so the function
// runs on that version too.
const runtime = `nodejs${process.versions.node.split('.')[0]}.x`;
writeFileSync(
  path.join(fn, '.vc-config.json'),
  json({ runtime, handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: false, supportsResponseStreaming: true }),
);

writeFileSync(
  path.join(output, 'config.json'),
  json({
    version: 3,
    routes: [
      // Hashed build assets never change.
      { src: '^/assets/(.*)$', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, continue: true },
      { handle: 'filesystem' },
      { src: '^/(.*)$', dest: '/index' },
    ],
  }),
);

console.log(`vercel-output: wrote .vercel/output (function on ${runtime})`);
