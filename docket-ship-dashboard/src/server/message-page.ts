// A plain page for the /auth routes' dead ends, which answer before the app
// renders. Server-only.
import 'server-only';

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function messagePage(status: number, title: string, message: string, cookies: string[]): Response {
  const headers = new Headers({ 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  for (const c of cookies) headers.append('set-cookie', c);
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · docket-ship</title>
<style>body{font:15px/1.5 system-ui,sans-serif;color:#2a2f36;background:#fbfcfd;max-width:36rem;margin:4rem auto;padding:0 1.25rem}a{color:#2b5fa8}</style>
</head><body><h1>${escape(title)}</h1><p>${escape(message)}</p>
<p><a href="/auth/login">Sign in with GitHub</a> · <a href="/">Back to the register</a></p></body></html>`;
  return new Response(html, { status, headers });
}
