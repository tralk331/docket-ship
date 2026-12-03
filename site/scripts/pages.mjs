// Which URLs to prerender, worked out from the route files in src/routes.
import { readdirSync } from 'node:fs';
import path from 'node:path';

const PAGE = /\.(tsx|jsx)$/;

/**
 * The URL paths of the static pages among route files (paths relative to
 * src/routes, with `/` separators). Follows filesystem-routing: `index` is
 * its folder's path, `(group)` folders add nothing, and a file next to a
 * folder of the same name is that folder's layout. Pages with a `[param]`
 * segment have no fixed URL and are returned in `dynamic`; the catch-all
 * `[...404]` is left out, since it becomes 404.html.
 */
export function pagePaths(files) {
  const pages = new Set();
  const dynamic = [];
  const folders = new Set(files.map((f) => path.posix.dirname(f)));
  for (const file of files) {
    if (!PAGE.test(file)) continue;
    const segments = file.replace(PAGE, '').split('/');
    if (segments.at(-1) === '[...404]') continue;
    // A layout (users.tsx beside users/) renders its children's URLs, not its own.
    if (folders.has(segments.join('/'))) continue;
    if (segments.some((s) => s.startsWith('['))) {
      dynamic.push(file);
      continue;
    }
    const parts = segments.filter((s) => !(s.startsWith('(') && s.endsWith(')')));
    if (parts.at(-1) === 'index') parts.pop();
    pages.add('/' + parts.join('/'));
  }
  return { pages: [...pages].sort(), dynamic };
}

/** Every file under `dir`, relative to it, with `/` separators. */
export function listFiles(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    return entry.isDirectory() ? listFiles(path.join(dir, entry.name), rel) : [rel];
  });
}

/** Where a page's HTML goes in the static output: `/a/b` is `a/b/index.html`. */
export function outputFile(page) {
  return page === '/' ? 'index.html' : `${page.slice(1)}/index.html`;
}
