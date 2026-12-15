import { userStorage } from '@utils/userStorage';

/**
 * In-memory snapshot of mailbox data that survives the mail layout unmounting
 * (e.g. opening the workspace admin panel and coming back). The mail layout
 * seeds its state from it so the sidebar renders at once instead of going
 * blank while the APIs reload; fresh data still replaces it in the background.
 *
 * Held in memory only: a full page reload starts empty. Entries are keyed by
 * login token + active linked account so another user/account never sees them.
 */
const cache = new Map<string, unknown>();

const scopeKey = (activeAccountId: string | null | undefined) =>
    `${userStorage.getItem('token') ?? ''}|${activeAccountId ?? ''}`;

export const readMailSessionCache = <T>(
    name: string,
    activeAccountId: string | null | undefined
): T | undefined => cache.get(`${name}|${scopeKey(activeAccountId)}`) as T | undefined;

export const writeMailSessionCache = <T>(
    name: string,
    activeAccountId: string | null | undefined,
    value: T
) => {
    cache.set(`${name}|${scopeKey(activeAccountId)}`, value);
};

export const clearMailSessionCache = () => cache.clear();
