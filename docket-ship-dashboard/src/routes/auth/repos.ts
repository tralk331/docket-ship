// POST /auth/repos: saves the repos the visitor picked on /connect into their
// session cookie. Only repos the app's installations let them read are kept.
import type { APIEvent } from 'filesystem-routing/api';

import {
  appSettings,
  clearCookie,
  MAX_REPOS,
  needsRefresh,
  readCookies,
  redirect,
  refreshSession,
  sameOrigin,
  SESSION_COOKIE,
  sessionCookie,
  unseal,
  type ChosenRepo,
  type Session,
} from '../../server/github-app';
import { installedRepos } from '../../server/github-repos';
import { messagePage } from '../../server/message-page';

export async function POST(event: APIEvent) {
  const app = appSettings();
  if (!app) return new Response('Not found', { status: 404 });
  const request = event.request;
  if (!sameOrigin(request)) return new Response('Forbidden', { status: 403 });

  let session = unseal<Session>(readCookies(request)[SESSION_COOKIE], app.key);
  if (session && needsRefresh(session)) {
    session = await refreshSession(app, session).catch(() => session);
  }
  if (!session) return redirect('/auth/login?return=/connect', [clearCookie(request, SESSION_COOKIE)]);

  const form = await request.formData();
  const picked = new Set(form.getAll('repo').map(String));

  let chosen: ChosenRepo[];
  try {
    const installations = await installedRepos(session.token);
    chosen = installations
      .flatMap((i) => i.repos)
      .filter((r) => picked.has(`${r.owner}/${r.repo}`))
      .slice(0, MAX_REPOS)
      .map(({ owner, repo, branch }) => ({ owner, repo, branch }));
  } catch (err) {
    console.error('[dashboard] listing installed repos failed:', (err as Error).message);
    return messagePage(502, 'Could not save', 'GitHub did not list your repositories. Try again.', []);
  }

  return redirect(chosen.length ? '/' : '/connect', [sessionCookie(request, { ...session, repos: chosen }, app)]);
}
