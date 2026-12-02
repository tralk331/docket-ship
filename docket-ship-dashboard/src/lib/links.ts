// Hrefs for the dashboard's pages. Repo names and doc ids come from config
// and export data, so every segment and value is encoded.
const enc = encodeURIComponent;

export const projectsHref = () => '/projects';
export const projectHref = (repo: string) => `/projects/${enc(repo)}`;
export const docHref = (repo: string, id: string) => `/projects/${enc(repo)}/${enc(id)}`;

function withQuery(path: string, query: Record<string, string | undefined>): string {
  const q = Object.entries(query)
    .filter((e): e is [string, string] => !!e[1])
    .map(([k, v]) => `${enc(k)}=${enc(v)}`)
    .join('&');
  return q ? `${path}?${q}` : path;
}

export const ticketsHref = (query: Record<string, string | undefined> = {}) => withQuery('/tickets', query);
export const decisionsHref = (query: Record<string, string | undefined> = {}) => withQuery('/decisions', query);
