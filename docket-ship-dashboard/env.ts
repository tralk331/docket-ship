import * as v from 'valibot';

// The typed env schema (probed by the plugin from the project root): plain
// objects of Standard Schema validators.
//
// `server` vars come through `virtual:solid-env/server` (server modules only;
// importing it from client code fails the build) and are read from
// process.env at boot, validated then. `client` vars must carry the public
// VITE_ prefix and come through `virtual:solid-env/client` as validated values
// baked into the bundle. Generated types land in solid-env.d.ts.
const path = v.pipe(v.string(), v.minLength(1));

export default {
  server: {
    // The repos to show (see dashboard.config.example.json), relative to the
    // directory the server starts in.
    DASHBOARD_CONFIG: v.optional(path, 'dashboard.config.json'),
    // docket_ship.py, whose `export --json` is the only way the dashboard
    // reads a repo (D-0011).
    DOCKET_SHIP_CLI: v.optional(path, '../cli/docket_ship.py'),
    // A Python 3.8+ executable to run the CLI with.
    PYTHON: v.optional(path, process.platform === 'win32' ? 'python' : 'python3'),

    // Where the repo list comes from: `config` reads DASHBOARD_CONFIG's local
    // checkouts; `github` lets each visitor sign in with the GitHub App and
    // pick their own repos (the demo site, D-0015). The GH_APP_* vars and
    // SESSION_SECRET are required for `github`; server/github-app.ts checks.
    DASHBOARD_SOURCE: v.optional(v.picklist(['config', 'github']), 'config'),
    GH_APP_CLIENT_ID: v.optional(v.string()),
    GH_APP_CLIENT_SECRET: v.optional(v.string()),
    /** The app's URL name, from https://github.com/apps/<slug>, for the install link. */
    GH_APP_SLUG: v.optional(v.string()),
    /** Encrypts the session cookie; at least 32 characters. */
    SESSION_SECRET: v.optional(v.string()),
    /** The site's public origin, e.g. https://demo.example.com; defaults to the request's. */
    PUBLIC_URL: v.optional(v.pipe(v.string(), v.url())),
  },
  client: {
    VITE_APP_NAME: v.optional(v.pipe(v.string(), v.minLength(1)), 'docket-ship'),
  },
};
