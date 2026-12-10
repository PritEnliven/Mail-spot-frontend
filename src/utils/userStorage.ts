/**
 * Storage for the signed-in user's session (token, profile, org meta).
 *
 * A normal tab keeps the session in localStorage, shared by every tab.
 *
 * A tab opened by an admin's "Login as user" is a *tab session*: it keeps its
 * own copy in sessionStorage. Without this, both tabs share one `token` key, so
 * impersonating a user replaces the admin's own session (an org admin is a
 * normal user), and any logout in either tab clears the token for both.
 *
 * Always read and write these keys through `userStorage`, never through
 * localStorage directly.
 */

export const USER_SESSION_KEYS = [
  'token',
  'email',
  'username',
  'id',
  'userId',
  'socketId',
  'ms_org_slug',
  'ms_org_name',
  'ms_onboarding_required',
] as const;

export type UserSessionKey = (typeof USER_SESSION_KEYS)[number];

const TAB_SESSION_FLAG = 'ms_tab_session';
const HANDOFF_PREFIX = 'ms_session_handoff_';
const HANDOFF_PARAM = 'sessionHandoff';
const HANDOFF_TTL_MS = 60_000;

export const isTabSession = (): boolean =>
  sessionStorage.getItem(TAB_SESSION_FLAG) === '1';

const store = (): Storage => (isTabSession() ? sessionStorage : localStorage);

export const userStorage = {
  getItem: (key: UserSessionKey): string | null => store().getItem(key),
  setItem: (key: UserSessionKey, value: string): void => store().setItem(key, value),
  removeItem: (key: UserSessionKey): void => store().removeItem(key),
};

/**
 * Remove the user session from this tab's storage. A tab session stays a tab
 * session (the flag is kept), so logging out there never falls back to, or
 * signs in as, the session other tabs share.
 */
export const clearUserSession = (): void => {
  const target = store();
  USER_SESSION_KEYS.forEach((key) => target.removeItem(key));
};

type SessionValues = Partial<Record<UserSessionKey, string | null | undefined>>;

const makeNonce = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;

/**
 * Open `path` in a new tab signed in with `session`, without touching this
 * tab's session. The values go through a one-time localStorage key that the
 * new tab reads and deletes on load, so the token never appears in the URL.
 * Returns false if the browser blocked the new tab.
 */
export const openUserSessionInNewTab = (session: SessionValues, path: string): boolean => {
  const nonce = makeNonce();
  const handoffKey = `${HANDOFF_PREFIX}${nonce}`;
  localStorage.setItem(handoffKey, JSON.stringify({ session, createdAt: Date.now() }));

  const url = new URL(path, window.location.origin);
  url.searchParams.set(HANDOFF_PARAM, nonce);
  const opened = window.open(`${url.pathname}${url.search}${url.hash}`, '_blank');
  if (!opened) {
    localStorage.removeItem(handoffKey);
    return false;
  }
  return true;
};

const sweepStaleHandoffs = () => {
  const now = Date.now();
  for (let i = localStorage.length - 1; i >= 0; i -= 1) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(HANDOFF_PREFIX)) continue;
    try {
      const { createdAt } = JSON.parse(localStorage.getItem(key) || '{}');
      if (typeof createdAt !== 'number' || now - createdAt > HANDOFF_TTL_MS) {
        localStorage.removeItem(key);
      }
    } catch {
      localStorage.removeItem(key);
    }
  }
};

/** Runs once when the app loads, before anything reads the session. */
const consumeHandoff = () => {
  if (typeof window === 'undefined') return;

  const url = new URL(window.location.href);
  const nonce = url.searchParams.get(HANDOFF_PARAM);
  if (nonce) {
    const handoffKey = `${HANDOFF_PREFIX}${nonce}`;
    const raw = localStorage.getItem(handoffKey);
    localStorage.removeItem(handoffKey);

    if (raw) {
      try {
        const { session, createdAt } = JSON.parse(raw) as {
          session: SessionValues;
          createdAt: number;
        };
        if (typeof createdAt === 'number' && Date.now() - createdAt <= HANDOFF_TTL_MS) {
          // window.open may copy the opener's sessionStorage: drop its session
          // and its active mailbox before storing the new one.
          USER_SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key));
          sessionStorage.removeItem('activeAccountId');
          sessionStorage.removeItem('activeAccountEmail');

          sessionStorage.setItem(TAB_SESSION_FLAG, '1');
          USER_SESSION_KEYS.forEach((key) => {
            const value = session?.[key];
            if (value) sessionStorage.setItem(key, value);
          });
        }
      } catch {
        // Malformed handoff: ignore, the tab keeps its normal session
      }
    }

    url.searchParams.delete(HANDOFF_PARAM);
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }

  sweepStaleHandoffs();
};

consumeHandoff();
