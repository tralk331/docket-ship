# docket-ship site

The public site described in [docs/spec/site.md](../docs/spec/site.md); the
draft copy is in [COPY.md](COPY.md). Work on it is tracked in T-0014.

Solid 2.0 with file-system routing (`src/routes`) and Tailwind CSS v4
(`src/App.css`). Its tokens, fonts, base styles and generic parts, the
masthead included, come from `@docket-ship/ui` in
[`packages/ui`](../packages/ui), shared with the dashboard (D-0024). Read
[AGENTS.md](AGENTS.md) before writing Solid code.

## How it renders

Pages render on the server, so search engines read their full content
without running scripts, but the site needs no server:

1. `vite build` runs in SSR start mode (`ssr: true`, `renderMode: 'async'`):
   client assets to `dist/client`, the request handler to `dist/server`.
2. `scripts/prerender.mjs` asks that handler for every page found in
   `src/routes` and writes the HTML into `dist/client` (`/docs/x` becomes
   `docs/x/index.html`), plus `404.html` from the catch-all route. A page
   that doesn't answer 200 fails the build.
3. In the browser each page hydrates, and links then navigate without a full
   reload.

A route with a parameter (`[slug].tsx`) has no fixed URL, so the script
lists its pages in `PARAM_PAGES`; a parameter route missing from that list
stops the build.

## Docs content

The docs pages are markdown in [`content/docs`](content/docs), one file per
page, with a `title`, `description`, `group` (Start, Guides or Reference)
and `order` header. `scripts/docs-plugin.ts` renders them at build time as
the `virtual:docs` module. A page can pull a file, or one `## Heading`
section of it, from elsewhere in the repo with
`<!-- include: path#Heading -->`, so the reference pages show the
conventions and the checks spec as they are. The tests fail on an em or en
dash anywhere in the docs or the route files.

## Scripts

Run `npm install` at the repo root (the npm workspace), then from `site/`:

| Command | Does |
| ------- | ---- |
| `npm run dev` | Dev server with SSR on http://localhost:3001 |
| `npm run build` | The build and the prerender, into `dist/client` |
| `npm run serve` | Serves `dist/client` as a static host would, on http://localhost:4173 |
| `npm test` | Vitest |

Lint runs from the repo root: `npm run lint`.

## Deploying on Vercel

`vercel.json` sets the build command, the output directory (`dist/client`)
and long caching for `/assets`. In the Vercel project:

- **Root Directory:** `site`, with "Include files outside the root directory
  in the Build Step" on, since the site imports `../packages/ui` and builds
  its docs and version from files elsewhere in the repo. Vercel
  finds the npm workspace and installs from the repo root.
- Leave the framework, build, output and install settings at their defaults;
  `vercel.json` covers them.
