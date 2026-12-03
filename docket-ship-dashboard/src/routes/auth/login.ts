// GET /auth/login: starts the GitHub App sign-in (D-0015). The state and the
// PKCE verifier wait in a short-lived sealed cookie for /auth/callback.
import type { APIEvent } from 'filesystem-routing/api';

import {
  appSettings,
  authorizeUrl,
  pendingCookie,
  randomToken,
  redirect,
  safeReturn,
  type PendingSignIn,
} from '../../server/github-app';

export function GET(event: APIEvent) {
  const app = appSettings();
  if (!app) return new Response('Not found', { status: 404 });
  const request = event.request;
  const pending: PendingSignIn = {
    state: randomToken(),
    verifier: randomToken(),
    returnTo: safeReturn(new URL(request.url).searchParams.get('return')),
  };
  return redirect(authorizeUrl(request, app, pending), [pendingCookie(request, pending, app)], 302);
}
