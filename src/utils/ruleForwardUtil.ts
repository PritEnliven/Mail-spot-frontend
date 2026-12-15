import { parseEmailAddress } from '@utils/emailUtil';

export type ForwardStatus = 'pending' | 'approved' | 'rejected';

export interface ForwardReviewer {
    id?: string;
    username?: string;
    email?: string;
    role?: string;
}

export interface ForwardRecipientEntry {
    email: string;
    status: ForwardStatus;
    requestedAt?: string | null;
    reviewedAt?: string | null;
    reviewedBy?: ForwardReviewer | null;
    rejectionReason?: string;
}

export interface RuleActionLike {
    type?: string;
    value?: unknown;
    emails?: unknown;
    forwardEmails?: unknown;
}

const VALID_STATUSES = new Set<ForwardStatus>(['pending', 'approved', 'rejected']);

const normalizeEmailString = (raw: unknown): string => {
    const text = String(raw ?? '').trim();
    if (!text || text === '[object Object]') return '';
    const parsed = parseEmailAddress(text);
    const email = (parsed.email || text).trim().toLowerCase();
    return email.includes('@') ? email : '';
};

const normalizeStatus = (raw: unknown): ForwardStatus => {
    const value = String(raw ?? '').trim().toLowerCase() as ForwardStatus;
    return VALID_STATUSES.has(value) ? value : 'pending';
};

const extractEntriesFromUnknown = (value: unknown, depth = 0): ForwardRecipientEntry[] => {
    if (depth > 4 || value == null || typeof value === 'boolean' || typeof value === 'number') {
        return [];
    }

    if (Array.isArray(value)) {
        return value.flatMap((item) => extractEntriesFromUnknown(item, depth + 1));
    }

    if (typeof value === 'object') {
        const record = value as Record<string, unknown>;
        if (record.email !== undefined || record.address !== undefined) {
            const email = normalizeEmailString(record.email ?? record.address);
            if (!email) return [];
            return [{
                email,
                status: normalizeStatus(record.status),
                requestedAt: typeof record.requestedAt === 'string' ? record.requestedAt : null,
                reviewedAt: typeof record.reviewedAt === 'string' ? record.reviewedAt : null,
                reviewedBy: (record.reviewedBy as ForwardReviewer | null) ?? null,
                rejectionReason: typeof record.rejectionReason === 'string' ? record.rejectionReason : '',
            }];
        }

        return ['value', 'emails', 'forwardEmails', 'forwardIt', 'recipients']
            .flatMap((key) => extractEntriesFromUnknown(record[key], depth + 1));
    }

    return String(value)
        .split(/[,;]/)
        .map((part) => normalizeEmailString(part))
        .filter(Boolean)
        .map((email) => ({
            email,
            status: 'pending' as ForwardStatus,
            requestedAt: null,
            reviewedAt: null,
            reviewedBy: null,
            rejectionReason: '',
        }));
};

export const isForwardActionType = (type?: string): boolean => {
    const normalized = String(type || '').toLowerCase();
    return normalized === 'forwardto' || normalized === 'forwardit' || normalized === 'forward';
};

/**
 * Extracts deduplicated forwarding recipient entries (with status) from rule actions.
 */
export const forwardEntriesFromActions = (
    actions: RuleActionLike[] | Record<string, unknown> | null | undefined,
): ForwardRecipientEntry[] => {
    const actionList: RuleActionLike[] = Array.isArray(actions)
        ? actions
        : actions && typeof actions === 'object'
            ? [{
                type: 'forwardIt',
                value: (actions as Record<string, unknown>).forwardEmails
                    ?? (actions as Record<string, unknown>).forwardIt,
                forwardEmails: (actions as Record<string, unknown>).forwardEmails,
            }]
            : [];

    const byEmail = new Map<string, ForwardRecipientEntry>();

    for (const action of actionList) {
        if (!isForwardActionType(action?.type)) continue;
        const candidates = [
            ...extractEntriesFromUnknown(action.value),
            ...extractEntriesFromUnknown(action.emails),
            ...extractEntriesFromUnknown(action.forwardEmails),
        ];

        for (const entry of candidates) {
            const existing = byEmail.get(entry.email);
            if (!existing || (existing.status === 'pending' && entry.status !== 'pending')) {
                byEmail.set(entry.email, entry);
            }
        }
    }

    return Array.from(byEmail.values());
};

export const formatForwardStatusLabel = (status: ForwardStatus): string => {
    switch (status) {
        case 'approved':
            return 'Approved';
        case 'rejected':
            return 'Rejected';
        default:
            return 'Pending';
    }
};
