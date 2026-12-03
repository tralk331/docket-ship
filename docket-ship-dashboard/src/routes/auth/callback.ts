// GET /auth/callback: GitHub sends the visitor back here with a code, which
// is swapped for their tokens. The tokens go into the session cookie and
// nowhere else (D-0015).
import type { APIEvent } from 'filesystem-routing/api';

import {
  appSettings,
  clearCookie,
  exchangeCode,
  OAUTH_COOKIE,
  readCookies,
  redirect,
  SESSION_COOKIE,
  sessionCookie,
  unseal,
  type PendingSignIn,
  type Session,
} from '../../server/github-app';
import { viewerLogin } from '../../server/github-repos';
import { messagePage } from '../../server/message-page';

export async function GET(event: APIEvent) {
  const app = appSettings();
  if (!app) return new Response('Not found', { status: 404 });
  const request = event.request;
  const params = new URL(request.url).searchParams;
  const clearPending = clearCookie(request, OAUTH_COOKIE, '/auth');

  // The visitor declined on GitHub.
  if (params.get('error')) return redirect('/', [clearPending]);

  // Installing the app on GitHub also signs in, but that flow did not start
  // here and carries no state to check. Start a proper sign-in instead;
  // GitHub completes it without asking again.
  const state = params.get('state');
  if (!state) return redirect('/auth/login?return=/connect');

  const cookies = readCookies(request);
  const pending = unseal<PendingSignIn>(cookies[OAUTH_COOKIE], app.key);
  const code = params.get('code');
  if (!code || !pending || pending.state !== state) {
    return messagePage(400, 'Sign-in expired', 'This sign-in expired or was started in another tab.', [clearPending]);
  }

  let session: Session;
  try {
    const tokens = await exchangeCode(request, app, code, pending.verifier);
    const login = await viewerLogin(tokens.token);
    // Signing in again keeps the repos picked before, for the same user.
    const previous = unseal<Session>(cookies[SESSION_COOKIE], app.key);
    session = { login, ...tokens, repos: previous?.login === login ? previous.repos : [] };
  } catch (err) {
    console.error('[dashboard] GitHub sign-in failed:', (err as Error).message);
    return messagePage(502, 'Sign-in failed', 'GitHub did not complete the sign-in.', [clearPending]);
  }

  const next = session.repos.length ? pending.returnTo : '/connect';
  return redirect(next, [sessionCookie(request, session, app), clearPending]);
}
