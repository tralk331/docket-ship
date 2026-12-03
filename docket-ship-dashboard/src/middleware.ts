// The server middleware chain (wired via `start.middleware` in
// vite.config.ts). Each function is `(event, next) => Response`: the request
// is `event.request`, and `next()` takes no arguments — assign
// `event.request` before calling it to hand a different request downstream.
// Per-request render inputs (`event.nonce`, `event.renderMode`) go on the
// event before `next()` too, since the page render runs inside it. The chain
// fronts every request the server dispatches — page renders, server function
// calls, and API routes alike — and runs inside the request-event scope, so
// getRequestEvent() works here exactly as in application code.
import type { StartMiddleware } from '@solidjs/vite-plugin';
import { createAPIHandler } from 'filesystem-routing/api';
import routes from 'virtual:file-routes';

import {
  appSettings,
  clearCookie,
  needsRefresh,
  readCookies,
  refreshSession,
  SESSION_COOKIE,
  sessionCookie,
  unseal,
  type Session,
} from './server/github-app';

// The demo site (D-0015): puts the visitor's session on `event.locals.session`
// for the server code below, refreshing an expiring token on the way. The
// fresh cookie rides on `event.response`, so it reaches whatever answers.
// /auth/* handles its own cookies.
const session: StartMiddleware = async (event, next) => {
  const app = appSettings();
  if (!app) return next();
  const request = event.request;
  event.locals.session = null;
  if (new URL(request.url).pathname.startsWith('/auth/')) return next();

  let current = unseal<Session>(readCookies(request)[SESSION_COOKIE], app.key);
  if (current && needsRefresh(current)) {
    try {
      const fresh = await refreshSession(app, current);
      event.response.headers.append(
        'set-cookie',
        fresh ? sessionCookie(request, fresh, app) : clearCookie(request, SESSION_COOKIE),
      );
      current = fresh;
    } catch {
      // GitHub unreachable: keep the cookie and try again next request.
      current = null;
    }
  }
  event.locals.session = current;
  return next();
};

// createAPIHandler serves the GET/POST/... exports of route modules
// (API routes, e.g. src/routes/auth/*.ts) and passes everything else down the chain. It takes
// the request event directly and hands that same event to the handler, with
// the matched params written onto it.
export default [session, createAPIHandler(routes)] satisfies StartMiddleware[];
