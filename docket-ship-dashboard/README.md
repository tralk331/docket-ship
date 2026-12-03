# docket-ship dashboard

The self-hosted, read-only team dashboard described in
[docs/spec/dashboard.md](../docs/spec/dashboard.md). Work on it is tracked in
T-0011 and T-0012.

Built on Solid 2.0 with streaming SSR, file-system routing
(`src/routes`) and Tailwind CSS v4 (`src/App.css`). Read [AGENTS.md](AGENTS.md)
before writing Solid code: 2.0 differs from 1.x and from React.

The design tokens, fonts, base styles and generic parts come from
`@docket-ship/ui` in [`packages/ui`](../packages/ui), which the public site
shares (D-0024). The repo root is an npm workspace, so install there.

## Setup

The server exports each repo with the docket-ship core compiled to
WebAssembly (D-0017), built from `../cli` by `npm run build:wasm`, which
`dev`, `build` and `test` run first (D-0020). It needs Rust with the wasm
target and the `wasm-bindgen` CLI of the version `cli/Cargo.lock` pins:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.130   # the script says if this differs
npm install           # at the repo root: the npm workspace (D-0024)
cp .env.example .env   # optional: every variable has a default (see env.ts)
```

The output, `src/server/wasm/`, is git-ignored. On Vercel the script
installs Rust and downloads `wasm-bindgen` itself.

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
server exports the project (D-0011) at the nearest folder at or above `path`
holding `docket-ship.cfg`, reading only files inside that folder, and keeps
the result in memory, re-reading at most every `refreshMinutes`. It never
writes to a repo and never pulls: keep the checkouts current yourself, for
example with a scheduled `git pull` (D-0021). The config file's location
can be overridden with `DASHBOARD_CONFIG`.

The revision clouds mark what changed since this browser's last visit
(kept in local storage; the dashboard has no accounts). On a first visit
they mark decisions dated in the last 7 days.

## The demo site: visitors bring their own repos

With `DASHBOARD_SOURCE=github` (D-0015) the dashboard ignores the config
file. Each visitor signs in with the GitHub App, picks up to 20 repos on
`/connect`, and sees those. There are no accounts and nothing is stored per
visitor on the server:

- The access token, refresh token and picked repos live in the `ds_session`
  cookie: `HttpOnly`, `SameSite=Lax`, `Secure` (except on plain-http
  localhost), and sealed with AES-256-GCM under `SESSION_SECRET`.
  `src/middleware.ts` refreshes the token when it is about to expire.
- On each read the server asks GitHub for the branch's commit with the
  visitor's token (`src/server/github-repos.ts`). That proves access; then
  the export cached for that commit is served, or the repo's tarball at that
  commit is unpacked in memory (`src/server/tar.ts` keeps only regular files
  below the archive's top folder) and exported; nothing is written to disk.
- Signing out revokes the token at GitHub and clears the cookie.

| Route | Does |
| ----- | ---- |
| `/auth/login` | Starts the sign-in (state and PKCE in a 10-minute `ds_oauth` cookie) |
| `/auth/callback` | Swaps GitHub's code for tokens; the app's callback URL |
| `/connect` | Lists the repos the app's installations can read, to pick from |
| `POST /auth/repos` | Saves the picked repos into the cookie |
| `POST /auth/logout` | Revokes the token and clears the cookie |

Register the app under GitHub → Settings → Developer settings → GitHub Apps:

| Setting | Value |
| ------- | ----- |
| Callback URL | `{origin}/auth/callback`; add `http://localhost:3000/auth/callback` for development |
| Expire user authorization tokens | On |
| Request user authorization (OAuth) during installation | On, so installing the app brings the visitor back to `/connect` signed in (`src/routes/auth/callback.ts`) |
| Webhook | Off |
| Repository permissions | **Contents** read-only (and the default **Metadata**) |
| Where can it be installed | Any account, so visitors can install it on their own repos |

The app's page gives `GH_APP_CLIENT_ID` (the Client ID, not the App ID) and
`GH_APP_CLIENT_SECRET` (generate one); `GH_APP_SLUG` is the name in
`https://github.com/apps/<slug>`, which the install link needs.
`SESSION_SECRET` is any random string of 32 or more characters, such as
`node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
All five are required in this mode; see `.env.example`'s demo block.

### Deploying the demo on Vercel

Vercel runs `npm run vercel-build`: the normal build (which first installs
Rust and `wasm-bindgen` and builds the core, D-0020), then
`scripts/vercel-output.mjs`, which writes Vercel's Build Output API layout to
`.vercel/output`. That holds `dist/client` as static files and one Node
function: `dist/server` bundled with rolldown into
`functions/index.func`, about 3 MB with no `node_modules`. The function
trusts Vercel's `x-forwarded-proto`, so the site's origin is `https://`
without setting `PUBLIC_URL`.

In the Vercel project:

- **Root Directory:** `docket-ship-dashboard`, with "Include files outside
  the root directory in the Build Step" on, since the build compiles `../cli`
  and imports `../packages/ui`. Vercel finds the npm workspace and installs
  from the repo root.
- **Framework Preset:** Other. **Build Command:** `npm run vercel-build`
  (Vercel picks it up on its own, but naming it removes doubt). Leave the
  output directory and install command at their defaults: Vercel reads
  `.vercel/output` as is.
- **Node.js version:** the function runs on the version the build uses.
- **Environment variables:** `DASHBOARD_SOURCE=github`, `GH_APP_CLIENT_ID`,
  `GH_APP_CLIENT_SECRET`, `GH_APP_SLUG` and `SESSION_SECRET`. Set
  `PUBLIC_URL` only to pin one domain.
- **The GitHub App:** add `https://<domain>/auth/callback` to its callback
  URLs.

## Views

| Route | Shows |
| ----- | ----- |
| `/` | The overview: one sheet per repo with its counts, latest decisions and first open tickets |
| `/tickets` | Every open ticket across projects, by priority, with held-by chains. Filters (`project`, `status`, `spec`, `assignee`, `priority`, `label`; `assignee=-` for unassigned) live in the URL |
| `/decisions` | Every decision, newest first, filterable by `project` and `status` |
| `/projects` | One row per repo: counts, check, last read, latest decision |
| `/projects/:name` | One repo: specs with their open tickets, decisions, tickets |
| `/projects/:name/:id` | One spec, decision or ticket, with its links both ways |
| `/connect` | Demo site only: pick the repos to show |

## Scripts

| Command | Does |
| ------- | ---- |
| `npm run build:wasm` | Builds the core into `src/server/wasm/` (run by `dev`, `build` and `test`) |
| `npm run dev` | Dev server with SSR on http://localhost:3000 |
| `npm run build` | Client assets to `dist/client`, handler and Node server to `dist/server` |
| `npm run vercel-build` | `build`, then Vercel's output in `.vercel/output` (see above) |
| `npm start` | Runs the production build (`dist/server/node.js`) |
| `npm test` | Vitest: `client` (jsdom, `src/**/*.test.{ts,tsx}` outside `src/server`) and `server` (node, `src/server/**/*.test.ts`) |
| `npm run lint` | At the repo root: oxlint with the Solid rules, over the dashboard and `packages/ui` (`oxlint.config.ts`) |

## Layout

| Path | Holds |
| ---- | ----- |
| `src/Document.tsx` | The HTML shell rendered on the server |
| `src/App.tsx` | The router and app-wide `<Title>` |
| `src/router.ts` | The router instance, built from `src/routes` |
| `src/routes/` | Pages, one per view above, and `[...404].tsx` the catch-all; `GET`/`POST` exports make API routes |
| `src/components/` | The dashboard's own parts (`parts.tsx`: doc links, row ids, notes, empty states; generic parts are in `@docket-ship/ui`), the overview's sheet, ticket rows, filters, masthead and revision delta |
| `src/server/` | Server-only: reading repos (`register.ts`) through the core's export (`export-core.ts`, over `wasm/`, which `scripts/build-wasm.mjs` generates), turning an export into a sheet (`sheet.ts`) and into docs (`docs.ts`); the demo's GitHub App sign-in (`github-app.ts`), repo reads (`github-repos.ts`) and tarball unpacking (`tar.ts`) |
| `src/lib/` | The server functions (`register.ts`), view-model types, derivations shared by the views (`model.ts`), hrefs (`links.ts`) and the since-last-visit diff (`changes.ts`, `use-changes.ts`) |
| `src/middleware.ts` | Server middleware chain: the demo's session, then API routes |
| `src/server-config.ts` | Registers the router as the single-flight collector for server functions |
| `env.ts` | Typed, validated environment variables |
| `scripts/` | `build-wasm.mjs` builds the core into `src/server/wasm/`; `vercel-output.mjs` writes Vercel's output |
