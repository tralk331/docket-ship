import { readFileSync } from 'node:fs';
import { fileRoutes } from 'filesystem-routing/vite';
import { defineConfig } from 'vitest/config';
import solid from '@solidjs/vite-plugin';
import tailwindcss from '@tailwindcss/vite';

import docs from './scripts/docs-plugin';

// The release the site describes: the CLI workspace's version.
const cargo = readFileSync(new URL('../cli/Cargo.toml', import.meta.url), 'utf8');
const version = /\[workspace\.package\][^[]*?\nversion = "([^"]+)"/.exec(cargo)?.[1];
if (!version) throw new Error('site: no [workspace.package] version in cli/Cargo.toml');

export default defineConfig({
  define: {
    __VERSION__: JSON.stringify(version),
  },
  plugins: [
    solid({
      // SSR start mode, so every page renders to HTML on the server. Search
      // engines need that HTML; a client-rendered shell would be empty.
      // `vite build` writes the client to dist/client and the handler to
      // dist/server, and scripts/prerender.mjs then runs every route through
      // the handler into static files, so the site needs no server.
      start: {
        // Wait for the whole page instead of streaming it, so each
        // prerendered file is complete.
        renderMode: 'async',
      },
      ssr: true,
      // Dev-only: capture control at /__solid/diagnostics.
      diagnostics: true,
      // `extensions` makes @solidjs/vite-plugin also compile the `?pick=` route
      // modules the fileRoutes plugin emits (their ids end in a query string).
      extensions: ['.jsx', '.tsx'],
    }),
    fileRoutes({ types: true }),
    // `virtual:docs`: site/content/docs rendered from markdown at build time.
    docs(),
    // Tailwind v4: the entry is src/App.css; the shared theme registers
    // @docket-ship/ui's own files for scanning.
    tailwindcss(),
  ],
  server: {
    port: 3001,
  },
  test: {
    environment: 'node',
    include: ['scripts/**/*.test.{mjs,ts}', 'src/**/*.test.{ts,tsx}'],
  },
  build: {
    target: 'esnext',
    assetsInlineLimit: 0,
  },
});
