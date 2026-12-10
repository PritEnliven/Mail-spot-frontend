import type { Email } from '@models/Email';

export type FlagRole = 'starred' | 'important';

export const STARRED_FLAG = '\\Flagged';

/** Starred lives in IMAP flags; list rows have no isStarred boolean. */
export function isEmailStarred(email: { flags?: string[] | null } | null | undefined): boolean {
    return Array.isArray(email?.flags) && email.flags.includes(STARRED_FLAG);
}

export function isEmailImportant(email: { isImportant?: boolean } | null | undefined): boolean {
    return email?.isImportant === true;
}

export function getEmailFlag(email: Email | null | undefined, role: FlagRole): boolean {
    return role === 'starred' ? isEmailStarred(email) : isEmailImportant(email);
}

/** Returns a copy of the email with the flag set, keeping flags[] and isStarred in step. */
export function withEmailFlag<T extends Email>(email: T, role: FlagRole, value: boolean): T {
    if (role === 'important') {
        return { ...email, isImportant: value };
    }
    const flags = (email.flags ?? []).filter((flag) => flag !== STARRED_FLAG);
    if (value) flags.push(STARRED_FLAG);
    return { ...email, flags, isStarred: value };
}

/** Virtual Starred / Important views (current_active_box "starred" / "important"). */
export function getFlagBoxRole(boxName: string | null | undefined): FlagRole | null {
    if (!boxName) return null;
    const normalized = decodeURIComponent(boxName).trim().toLowerCase();
    if (normalized === 'starred') return 'starred';
    if (normalized === 'important') return 'important';
    return null;
}

export function isFlagBoxName(boxName: string | null | undefined): boolean {
    return getFlagBoxRole(boxName) !== null;
}

/** Real IMAP folder of a row, as listed in boxName[0]. */
export function getEmailRealFolder(email: Pick<Email, 'boxName'> | null | undefined): string | null {
    const boxes = email?.boxName as unknown;
    if (Array.isArray(boxes) && boxes[0]) return String(boxes[0]);
    if (typeof boxes === 'string' && boxes) return boxes;
    return null;
}

/**
 * Inside Starred / Important, delete / move / read must target each email's real folder.
 * Returns one entry per folder. Outside those views everything goes to the current box.
 */
export function groupMessageIdsByFolder(
    messageIds: string[],
    emails: Email[],
    currentBox: string,
): Array<{ folder: string; messageIds: string[] }> {
    if (!isFlagBoxName(currentBox)) {
        return messageIds.length ? [{ folder: currentBox, messageIds }] : [];
    }

    const byId = new Map(emails.map((email) => [email.messageId, email]));
    const groups = new Map<string, string[]>();
    for (const id of messageIds) {
        // Unknown folder: fall back to INBOX rather than the virtual box, which the
        // folder-scoped endpoints cannot open.
        const folder = getEmailRealFolder(byId.get(id)) ?? 'INBOX';
        const list = groups.get(folder);
        if (list) list.push(id);
        else groups.set(folder, [id]);
    }
    return Array.from(groups, ([folder, ids]) => ({ folder, messageIds: ids }));
}

export interface FlagBoxCount {
    unreadCount?: number;
    totalCount?: number;
    readCount?: number;
    threadUnreadCount?: number;
    threadTotalCount?: number;
    threadReadCount?: number;
    isTotal?: boolean;
}

export type FlagBoxCounts = Partial<Record<FlagRole, FlagBoxCount>>;
