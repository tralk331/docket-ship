// Values the build provides (vite.config.ts).

/** The current release, from cli/Cargo.toml. */
declare const __VERSION__: string;

/** The docs pages, rendered from site/content/docs (scripts/docs-plugin.ts). */
declare module 'virtual:docs' {
  const pages: import('../scripts/docs-plugin').DocPage[];
  export default pages;
}
