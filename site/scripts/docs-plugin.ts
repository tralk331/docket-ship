// `virtual:docs`: the docs pages in site/content/docs, rendered from
// markdown at build time. A page can pull text from the repo's own files
// with `<!-- include: path#Heading -->`, so the reference pages show the
// conventions and the checks spec as they are, never a copy.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked, type Tokens } from 'marked';
import type { Plugin } from 'vite';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = path.resolve(SITE, '..');
export const CONTENT = path.join(SITE, 'content/docs');
const BLOB = 'https://github.com/tralk331/docket-ship/blob/main/';
const GROUPS = ['Start', 'Guides', 'Reference'];
const ID = 'virtual:docs';

export interface DocPage {
  slug: string;
  title: string;
  description: string;
  group: string;
  order: number;
  /** The markdown file, relative to the repo root, for "Edit this page". */
  source: string;
  html: string;
  /** The page's h2 sections, for its contents list. */
  sections: { id: string; text: string }[];
}

/** `key: value` lines between `---` fences at the top; the rest is the body. */
export function splitHeader(text: string): { meta: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { meta: {}, body: text };
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const at = line.indexOf(':');
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return { meta, body: text.slice(match[0].length) };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Applies `fn` to the text outside fenced blocks and inline code. */
function outsideCode(markdown: string, fn: (text: string) => string): string {
  return markdown
    .split(/(^```[\s\S]*?^```)/m)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .split(/(`+[^`]*`+)/)
            .map((p, j) => (j % 2 ? p : fn(p)))
            .join(''),
    )
    .join('');
}

/** Decision ids of this repo, to their files (`D-0001` to `docs/decisions/D-0001-<slug>.md`). */
function decisionFiles(): Map<string, string> {
  const dir = path.join(REPO, 'docs/decisions');
  return new Map(readdirSync(dir).map((f) => [f.slice(0, 6), `docs/decisions/${f}`]));
}

/**
 * Text from a repo file for an include: without its header and title, and
 * only the `## Heading` section when one is named. Relative links point at
 * the file on GitHub, and decision citations link to their decisions.
 */
export function included(spec: string, read: (file: string) => string, decisions: Map<string, string>): string {
  const [file, heading] = spec.split('#');
  let body = splitHeader(read(file)).body.replace(/^\s*<!--.*-->\s*/, '');
  body = body.replace(/^\s*# .*\r?\n+/, '');
  if (heading) {
    const lines = body.split(/\r?\n/);
    const start = lines.findIndex((l) => l === `## ${heading}`);
    if (start < 0) throw new Error(`docs: no "## ${heading}" in ${file}`);
    const end = lines.findIndex((l, i) => i > start && l.startsWith('## '));
    body = lines.slice(start + 1, end < 0 ? undefined : end).join('\n');
  }
  const dir = path.posix.dirname(file);
  return outsideCode(body, (text) =>
    text
      .replace(
        /\]\((?!https?:|#|\/)([^)]+)\)/g,
        (_, link: string) => `](${BLOB}${path.posix.normalize(`${dir}/${link}`)})`,
      )
      .replace(/\[(D-\d{4})\](?!\()/g, (whole, id: string) =>
        decisions.has(id) ? `[\\[${id}\\]](${BLOB}${decisions.get(id)})` : whole,
      ),
  ).trim();
}

/** One page's markdown to HTML, with ids on its headings. */
export function render(markdown: string): { html: string; sections: DocPage['sections'] } {
  const sections: DocPage['sections'] = [];
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const text = this.parser.parseInline(tokens);
        const id = slugify(text);
        // The contents list shows the heading's words, without its citations.
        const plain = text
          .replace(/<[^>]+>/g, '')
          .replace(/\s*\[D-\d{4}\]/g, '')
          .trim();
        if (depth === 2) sections.push({ id, text: plain });
        return `<h${depth} id="${id}">${text}</h${depth}>\n`;
      },
      link({ href, tokens }: Tokens.Link) {
        const text = this.parser.parseInline(tokens);
        const external = /^https?:/.test(href);
        // A decision citation never breaks inside its id.
        const cite = /^\[D-\d{4}\]$/.test(text);
        return `<a href="${href}"${external ? ' rel="external"' : ''}${cite ? ' class="cite"' : ''}>${text}</a>`;
      },
    },
  });
  // Code blocks and tables scroll sideways when they are wider than the
  // page, so they take keyboard focus to be scrollable without a pointer.
  const html = marked
    .parse(markdown, { async: false })
    .replace(/<pre>/g, '<pre tabindex="0">')
    .replace(/<table>/g, '<table tabindex="0">');
  return { html, sections };
}

export function loadPages(): { pages: DocPage[]; files: string[] } {
  const files: string[] = [];
  const decisions = decisionFiles();
  const read = (file: string) => {
    files.push(path.join(REPO, file));
    return readFileSync(path.join(REPO, file), 'utf8');
  };
  const pages = readdirSync(CONTENT)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const source = `site/content/docs/${f}`;
      const { meta, body } = splitHeader(read(source));
      const expanded = body.replace(/<!-- include: (\S+) -->/g, (_, spec: string) => included(spec, read, decisions));
      const { html, sections } = render(expanded);
      const group = meta.group ?? 'Guides';
      if (!GROUPS.includes(group)) throw new Error(`docs: ${source} has unknown group "${group}"`);
      return {
        slug: f.replace(/\.md$/, ''),
        title: meta.title ?? f,
        description: meta.description ?? '',
        group,
        order: Number(meta.order ?? 99),
        source,
        html,
        sections,
      };
    })
    .sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.order - b.order);
  return { pages, files };
}

export default function docs(): Plugin {
  let watched = new Set<string>();
  return {
    name: 'docket-ship-docs',
    resolveId: (id) => (id === ID ? `\0${ID}` : null),
    load(id) {
      if (id !== `\0${ID}`) return null;
      const { pages, files } = loadPages();
      watched = new Set(files);
      for (const file of files) this.addWatchFile(file);
      return `export default ${JSON.stringify(pages)};`;
    },
    hotUpdate({ file }) {
      if (!watched.has(path.resolve(file)) && !path.resolve(file).startsWith(CONTENT)) return;
      const mod = this.environment.moduleGraph.getModuleById(`\0${ID}`);
      if (mod) this.environment.moduleGraph.invalidateModule(mod);
      this.environment.hot.send({ type: 'full-reload' });
      return [];
    },
  };
}
