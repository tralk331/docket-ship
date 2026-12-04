// Renders every page through the server build into static HTML in
// dist/client, so the site can be served as plain files while search
// engines still get each page's full content. Runs after `vite build`.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { listFiles, outputFile, pagePaths } from './pages.mjs';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const client = path.join(site, 'dist/client');
const ORIGIN = 'http://localhost';

const { handleRequest } = await import(pathToFileURL(path.join(site, 'dist/server/server.js')).href);

async function render(page) {
  const response = await handleRequest(new Request(ORIGIN + page, { headers: { accept: 'text/html' } }));
  return { status: response.status, html: await response.text() };
}

function write(file, html) {
  const target = path.join(client, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, html);
}

// The pages of routes with a parameter, by route file.
const PARAM_PAGES = {
  'docs/[page].tsx': () =>
    listFiles(path.join(site, 'content/docs'))
      .filter((f) => f.endsWith('.md'))
      .map((f) => `/docs/${f.replace(/\.md$/, '')}`),
};

const found = pagePaths(listFiles(path.join(site, 'src/routes')));
const unlisted = found.dynamic.filter((route) => !PARAM_PAGES[route]);
if (unlisted.length) {
  console.error(`prerender: these routes have parameters and no fixed URL; list their pages here: ${unlisted.join(', ')}`);
  process.exit(1);
}
const pages = [...found.pages, ...found.dynamic.flatMap((route) => PARAM_PAGES[route]())];

let failed = false;
for (const page of pages) {
  const { status, html } = await render(page);
  if (status !== 200) {
    console.error(`prerender: ${page} answered ${status}`);
    failed = true;
    continue;
  }
  write(outputFile(page), html);
  console.log(`prerender: ${page} -> dist/client/${outputFile(page)}`);
}

// Static hosts serve 404.html for any path without a file.
const missing = await render('/__no-such-page__');
if (missing.status !== 404) {
  console.error(`prerender: the not-found page answered ${missing.status}, not 404`);
  failed = true;
} else {
  write('404.html', missing.html);
  console.log('prerender: not found -> dist/client/404.html');
}

if (failed) process.exit(1);
