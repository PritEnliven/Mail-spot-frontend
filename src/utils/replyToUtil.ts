import type { Email, EmailAddress } from '@models/Email';

/** Reply-To addresses with a usable email. `undefined` (older synced mail) is treated as `[]`. */
export const getReplyToAddresses = (email: Pick<Email, 'replyTo'>): EmailAddress[] =>
    (email.replyTo ?? []).filter((v) => !!v?.email);

/**
 * Reply-To addresses to show in the email header: every Reply-To the email has,
 * even when it is the same as the sender. Returns `[]` (hide the row) only when
 * the email has no Reply-To header.
 */
export const getDisplayReplyTo = (email: Pick<Email, 'replyTo' | 'from'>): EmailAddress[] =>
    getReplyToAddresses(email);
