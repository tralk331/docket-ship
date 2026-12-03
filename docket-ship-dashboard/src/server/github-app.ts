// The demo site's GitHub App sign-in (D-0015): app settings, the sealed
// session cookie, and the OAuth calls. The visitor's tokens live only in that
// cookie; the server never stores or logs them. Server-only.
import 'server-only';

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { parseCookieHeader, serializeCookie, type CookieOptions } from '@solidjs/web';
import { env } from 'virtual:solid-env/server';

export const SESSION_COOKIE = 'ds_session';
export const OAUTH_COOKIE = 'ds_oauth';

/** One repo a visitor chose to show. */
export interface ChosenRepo {
  owner: string;
  repo: string;
  branch: string;
}

/** What the session cookie holds. */
export interface Session {
  login: string;
  token: string;
  /** Epoch ms; 0 when the token does not expire. */
  tokenExpires: number;
  refresh: string | null;
  /** Epoch ms; 0 when there is no refresh token or it does not expire. */
  refreshExpires: number;
  repos: ChosenRepo[];
}

/** The pending sign-in, between /auth/login and /auth/callback. */
export interface PendingSignIn {
  state: string;
  verifier: string;
  /** Where to go after signing in. */
  returnTo: string;
}

export const MAX_REPOS = 20;

// ── App settings ────────────────────────────────────────────────────────────

export interface AppSettings {
  clientId: string;
  clientSecret: string;
  slug: string | null;
  key: Buffer;
}

let settings: AppSettings | null | undefined;

/** The app's settings in `github` mode, or null in `config` mode. Throws when `github` mode is misconfigured. */
export function appSettings(): AppSettings | null {
  if (settings !== undefined) return settings;
  if (env.DASHBOARD_SOURCE !== 'github') return (settings = null);
  const missing = (['GH_APP_CLIENT_ID', 'GH_APP_CLIENT_SECRET', 'SESSION_SECRET'] as const).filter((k) => !env[k]);
  if (missing.length) {
    throw new Error(`DASHBOARD_SOURCE=github needs ${missing.join(', ')}.`);
  }
  if (env.SESSION_SECRET!.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters.');
  settings = {
    clientId: env.GH_APP_CLIENT_ID!,
    clientSecret: env.GH_APP_CLIENT_SECRET!,
    slug: env.GH_APP_SLUG || null,
    key: createHash('sha256').update(`docket-ship session v1\0${env.SESSION_SECRET}`).digest(),
  };
  return settings;
}

/** The page where a visitor installs the app on more repos. */
export function installUrl(app: AppSettings): string {
  return app.slug ? `https://github.com/apps/${encodeURIComponent(app.slug)}/installations/new` : 'https://github.com/settings/installations';
}

// ── Sealed cookies ──────────────────────────────────────────────────────────

/** Encrypts and authenticates a value (AES-256-GCM), so the cookie is opaque and tamper-proof. */
export function seal(value: unknown, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

/** The sealed value, or null when it is missing, forged or sealed with another key. */
export function unseal<T>(sealed: string | undefined, key: Buffer): T | null {
  if (!sealed) return null;
  try {
    const raw = Buffer.from(sealed, 'base64url');
    if (raw.length < 29) return null;
    const decipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const text = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/** The site's public origin: PUBLIC_URL, or the request's own. */
export function originOf(request: Request): string {
  return env.PUBLIC_URL ? new URL(env.PUBLIC_URL).origin : new URL(request.url).origin;
}

function cookieOptions(request: Request, maxAge: number, path = '/'): CookieOptions {
  // Secure everywhere but plain-http localhost, where browsers would drop it.
  const { protocol, hostname } = new URL(originOf(request));
  const local = protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1');
  return { path, maxAge, httpOnly: true, secure: !local, sameSite: 'lax' };
}

export function readCookies(request: Request): Record<string, string> {
  return parseCookieHeader(request.headers.get('cookie'));
}

const HALF_YEAR = 182 * 24 * 3600;

export function sessionCookie(request: Request, session: Session, app: AppSettings): string {
  const until = session.refreshExpires || session.tokenExpires;
  const maxAge = until ? Math.max(60, Math.floor((until - Date.now()) / 1000)) : HALF_YEAR;
  return serializeCookie(SESSION_COOKIE, seal(session, app.key), cookieOptions(request, maxAge));
}

export function clearCookie(request: Request, name: string, path = '/'): string {
  return serializeCookie(name, '', cookieOptions(request, 0, path));
}

export function pendingCookie(request: Request, pending: PendingSignIn, app: AppSettings): string {
  return serializeCookie(OAUTH_COOKIE, seal(pending, app.key), cookieOptions(request, 600, '/auth'));
}

// ── OAuth ───────────────────────────────────────────────────────────────────

export const randomToken = () => randomBytes(32).toString('base64url');
export const challengeOf = (verifier: string) => createHash('sha256').update(verifier).digest('base64url');

export const callbackUrl = (request: Request) => `${originOf(request)}/auth/callback`;

export function authorizeUrl(request: Request, app: AppSettings, pending: PendingSignIn): string {
  const q = new URLSearchParams({
    client_id: app.clientId,
    redirect_uri: callbackUrl(request),
    state: pending.state,
    code_challenge: challengeOf(pending.verifier),
    code_challenge_method: 'S256',
  });
  return `https://github.com/login/oauth/authorize?${q}`;
}

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
  error?: string;
  error_description?: string;
}

export class TokenError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function tokenRequest(params: Record<string, string>): Promise<Omit<Session, 'login' | 'repos'>> {
  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new TokenError('http', `GitHub answered ${res.status} to the token request.`);
  const body = (await res.json()) as TokenResponse;
  if (!body.access_token) {
    throw new TokenError(body.error ?? 'unknown', body.error_description ?? 'GitHub gave no token.');
  }
  const now = Date.now();
  return {
    token: body.access_token,
    tokenExpires: body.expires_in ? now + body.expires_in * 1000 : 0,
    refresh: body.refresh_token ?? null,
    refreshExpires: body.refresh_token_expires_in ? now + body.refresh_token_expires_in * 1000 : 0,
  };
}

export function exchangeCode(request: Request, app: AppSettings, code: string, verifier: string) {
  return tokenRequest({
    client_id: app.clientId,
    client_secret: app.clientSecret,
    code,
    redirect_uri: callbackUrl(request),
    code_verifier: verifier,
  });
}

// A refresh token works once. Requests that arrive together with the same
// expired token share one refresh, so the second does not spend a used token.
const refreshing = new Map<string, Promise<Session | null>>();

/**
 * A session with a fresh token, or null when the refresh token was refused
 * (the visitor must sign in again). Network failures throw: the caller keeps
 * the old cookie and tries again on the next request.
 */
export function refreshSession(app: AppSettings, session: Session): Promise<Session | null> {
  const refresh = session.refresh;
  if (!refresh) return Promise.resolve(null);
  let pending = refreshing.get(refresh);
  if (!pending) {
    pending = tokenRequest({
      client_id: app.clientId,
      client_secret: app.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refresh,
    })
      .then((tokens) => ({ ...session, ...tokens }))
      .catch((err: unknown) => {
        if (err instanceof TokenError && err.code !== 'http') return null;
        throw err;
      })
      .finally(() => setTimeout(() => refreshing.delete(refresh), 30_000));
    refreshing.set(refresh, pending);
  }
  return pending;
}

/** True when the token is expired or about to be. */
export const needsRefresh = (session: Session) => session.tokenExpires !== 0 && session.tokenExpires - 60_000 < Date.now();

/** Revokes the visitor's token at GitHub, so signing out also ends the grant. Best effort. */
export async function revokeToken(app: AppSettings, token: string): Promise<void> {
  const basic = Buffer.from(`${app.clientId}:${app.clientSecret}`).toString('base64');
  await fetch(`https://api.github.com/applications/${encodeURIComponent(app.clientId)}/token`, {
    method: 'DELETE',
    headers: { authorization: `Basic ${basic}`, accept: 'application/vnd.github+json' },
    body: JSON.stringify({ access_token: token }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined);
}

// ── Request helpers ─────────────────────────────────────────────────────────

/** The session the middleware put on the request, or null. */
export function sessionOf(locals: Record<string | number | symbol, unknown>): Session | null {
  return (locals.session as Session | null | undefined) ?? null;
}

/** A redirect whose headers can still be written (Response.redirect's cannot). */
export function redirect(location: string, cookies: string[] = [], status = 303): Response {
  const headers = new Headers({ location, 'cache-control': 'no-store' });
  for (const c of cookies) headers.append('set-cookie', c);
  return new Response(null, { status, headers });
}

/** POSTs must come from this site: the cookie is SameSite=Lax, and this closes the rest. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  return origin === null || origin === originOf(request);
}

/** Only same-site paths may be returned to after signing in. */
export function safeReturn(path: string | null | undefined): string {
  return path && path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\') ? path : '/';
}
