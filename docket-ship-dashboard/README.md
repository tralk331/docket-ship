# docket-ship dashboard

The self-hosted, read-only team dashboard described in
[docs/spec/dashboard.md](../docs/spec/dashboard.md). Work on it is tracked in
T-0011 and T-0012.

Built on Solid 2.0 with streaming SSR, file-system routing
(`src/routes`) and Tailwind CSS v4 (`src/App.css`). Read [AGENTS.md](AGENTS.md)
before writing Solid code: 2.0 differs from 1.x and from React.

## Setup

```sh
npm install
cp .env.example .env   # optional: every variable has a default (see env.ts)
```

## Configure

The dashboard shows the repositories listed in `dashboard.config.json`
(git-ignored, since paths differ per machine). Start from the example:

```sh
cp dashboard.config.example.json dashboard.config.json
```

```json
{
  "refreshMinutes": 10,
  "repos": [{ "name": "docket-ship", "path": ".." }]
}
```

`path` is a local checkout, relative to the config file. Two optional keys
link each doc page to its file on the repo's web host ("View file"):

- `webUrl`, such as `https://github.com/org/repo`, gives GitHub-style links
  (`{webUrl}/blob/{branch}/{path}`), which GitLab and Gitea also accept.
- `fileUrl` is a template for any other host, holding `{path}` and
  optionally `{branch}`, such as
  `https://dev.azure.com/org/project/_git/repo?path=/{path}&version=GB{branch}`.

For each repo the
server runs `docket_ship.py export --json` (D-0011) and keeps the result in
memory, re-reading at most every `refreshMinutes`. It never writes to a repo
and does not pull yet (T-0011). Environment overrides, all optional:
`DASHBOARD_CONFIG`, `DOCKET_SHIP_CLI` (default `../cli/docket_ship.py`) and
`PYTHON` (default `python3`, or `python` on Windows).

The revision clouds mark what changed since this browser's last visit
(kept in local storage; the dashboard has no accounts). On a first visit
they mark decisions dated in the last 7 days.

## Views

| Route | Shows |
| ----- | ----- |
| `/` | The overview: one sheet per repo with its counts, latest decisions and first open tickets |
| `/tickets` | Every open ticket across projects, by priority, with held-by chains. Filters (`project`, `status`, `spec`, `assignee`, `priority`, `label`; `assignee=-` for unassigned) live in the URL |
| `/decisions` | Every decision, newest first, filterable by `project` and `status` |
| `/projects` | One row per repo: counts, check, last read, latest decision |
| `/projects/:name` | One repo: specs with their open tickets, decisions, tickets |
| `/projects/:name/:id` | One spec, decision or ticket, with its links both ways |

## Scripts

| Command | Does |
| ------- | ---- |
| `npm run dev` | Dev server with SSR on http://localhost:3000 |
| `npm run build` | Client assets to `dist/client`, handler and Node server to `dist/server` |
| `npm start` | Runs the production build (`dist/server/node.js`) |
| `npm test` | Vitest: `client` (jsdom, `src/**/*.test.{ts,tsx}` outside `src/server`) and `server` (node, `src/server/**/*.test.ts`) |
| `npm run lint` | oxlint with the Solid rules |

## Layout

| Path | Holds |
| ---- | ----- |
| `src/Document.tsx` | The HTML shell rendered on the server |
| `src/App.tsx` | The router and app-wide `<Title>` |
| `src/router.ts` | The router instance, built from `src/routes` |
| `src/routes/` | Pages, one per view above, and `[...404].tsx` the catch-all; `GET`/`POST` exports make API routes |
| `src/components/` | The register's shared parts (`parts.tsx`), the overview's sheet, ticket rows, filters, masthead and revision delta |
| `src/server/` | Server-only: reading repos through the export (`register.ts`), turning an export into a sheet (`sheet.ts`) and into docs (`docs.ts`) |
| `src/lib/` | The server functions (`register.ts`), view-model types, derivations shared by the views (`model.ts`), hrefs (`links.ts`) and the since-last-visit diff (`changes.ts`, `use-changes.ts`) |
| `src/middleware.ts` | Server middleware chain; dispatches API routes |
| `src/server-config.ts` | Registers the router as the single-flight collector for server functions |
| `env.ts` | Typed, validated environment variables |
