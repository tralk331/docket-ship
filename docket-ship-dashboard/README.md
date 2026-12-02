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

## Scripts

| Command | Does |
| ------- | ---- |
| `npm run dev` | Dev server with SSR on http://localhost:3000 |
| `npm run build` | Client assets to `dist/client`, handler and Node server to `dist/server` |
| `npm start` | Runs the production build (`dist/server/node.js`) |
| `npm test` | Vitest: `client` (jsdom, `src/**/*.test.tsx`) and `server` (node, `src/server/**/*.test.ts`) |
| `npm run lint` | oxlint with the Solid rules |

## Layout

| Path | Holds |
| ---- | ----- |
| `src/Document.tsx` | The HTML shell rendered on the server |
| `src/App.tsx` | The router and app-wide `<Title>` |
| `src/router.ts` | The router instance, built from `src/routes` |
| `src/routes/` | Pages (`index.tsx`, the `[...404].tsx` catch-all); `GET`/`POST` exports make API routes |
| `src/middleware.ts` | Server middleware chain; dispatches API routes |
| `src/server-config.ts` | Registers the router as the single-flight collector for server functions |
| `env.ts` | Typed, validated environment variables |
