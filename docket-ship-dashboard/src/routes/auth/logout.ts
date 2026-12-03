// POST /auth/logout: revokes the visitor's token at GitHub and clears the
// session cookie. Nothing about the visitor is left on the server.
import type { APIEvent } from 'filesystem-routing/api';

import {
  appSettings,
  clearCookie,
  readCookies,
  redirect,
  revokeToken,
  sameOrigin,
  SESSION_COOKIE,
  unseal,
  type Session,
} from '../../server/github-app';

export async function POST(event: APIEvent) {
  const app = appSettings();
  if (!app) return new Response('Not found', { status: 404 });
  const request = event.request;
  if (!sameOrigin(request)) return new Response('Forbidden', { status: 403 });
  const session = unseal<Session>(readCookies(request)[SESSION_COOKIE], app.key);
  if (session) await revokeToken(app, session.token);
  return redirect('/', [clearCookie(request, SESSION_COOKIE)]);
}
