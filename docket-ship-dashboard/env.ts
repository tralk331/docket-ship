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
  },
  client: {
    VITE_APP_NAME: v.optional(v.pipe(v.string(), v.minLength(1)), 'docket-ship'),
  },
};
