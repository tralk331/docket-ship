// Addresses outside the site, in one place.
export const DASHBOARD_URL = 'https://dashboard.docketship.app';
export const REPO_URL = 'https://github.com/tralk331/docket-ship';
export const RELEASES_URL = `${REPO_URL}/releases/latest`;
export const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;

/** The current release, from cli/Cargo.toml at build time. */
export const VERSION: string = __VERSION__;

/** The command that installs the Claude Code plugin. */
export const PLUGIN_INSTALL = '/plugin install docket-ship --marketplace tralk331/docket-ship';
