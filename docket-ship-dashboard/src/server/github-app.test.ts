import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { challengeOf, needsRefresh, safeReturn, seal, unseal, type Session } from './github-app';
import { displayNames } from './register';

const key = randomBytes(32);
const session: Session = {
  login: 'octo',
  token: 'ghu_token',
  tokenExpires: Date.now() + 8 * 3600_000,
  refresh: 'ghr_refresh',
  refreshExpires: Date.now() + 180 * 86400_000,
  repos: [{ owner: 'org', repo: 'api', branch: 'main' }],
};

describe('sealed cookies', () => {
  it('round-trips and hides the token', () => {
    const sealed = seal(session, key);
    expect(sealed).not.toContain('ghu_');
    expect(Buffer.from(sealed, 'base64url').toString('latin1')).not.toContain('ghu_');
    expect(unseal<Session>(sealed, key)).toEqual(session);
  });

  it('refuses a tampered value', () => {
    const raw = Buffer.from(seal(session, key), 'base64url');
    raw[raw.length - 1]! ^= 1;
    expect(unseal(raw.toString('base64url'), key)).toBeNull();
  });

  it('refuses another key, garbage and nothing', () => {
    expect(unseal(seal(session, key), randomBytes(32))).toBeNull();
    expect(unseal('not-a-cookie', key)).toBeNull();
    expect(unseal(undefined, key)).toBeNull();
  });
});

describe('needsRefresh', () => {
  it('refreshes a minute before expiry, never for tokens that do not expire', () => {
    expect(needsRefresh({ ...session, tokenExpires: Date.now() + 30_000 })).toBe(true);
    expect(needsRefresh({ ...session, tokenExpires: Date.now() + 3600_000 })).toBe(false);
    expect(needsRefresh({ ...session, tokenExpires: 0 })).toBe(false);
  });
});

describe('safeReturn', () => {
  it('allows only same-site paths', () => {
    expect(safeReturn('/connect')).toBe('/connect');
    expect(safeReturn('//evil.example')).toBe('/');
    expect(safeReturn('/\\evil.example')).toBe('/');
    expect(safeReturn('https://evil.example')).toBe('/');
    expect(safeReturn(null)).toBe('/');
  });
});

describe('PKCE', () => {
  it('derives the S256 challenge (RFC 7636 appendix B)', () => {
    expect(challengeOf('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
});

describe('displayNames', () => {
  it('adds the owner only when two repos share a name', () => {
    expect(
      displayNames([
        { owner: 'a', repo: 'web', branch: 'main' },
        { owner: 'b', repo: 'web', branch: 'main' },
        { owner: 'a', repo: 'api', branch: 'main' },
      ]),
    ).toEqual(['a-web', 'b-web', 'api']);
  });
});
