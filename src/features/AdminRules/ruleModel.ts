export type IntentStatus = 'ready' | 'failed' | 'pending';

export interface RuleMemberUser {
    id: string;
    name: string;
    email: string;
    initial: string;
}

export interface RuleMemberGroup {
    id: string;
    name: string;
    memberCount: number;
}

export interface RuleMembers {
    appliesToAll: boolean;
    total: number;
    users: RuleMemberUser[];
    groups: RuleMemberGroup[];
    userIds: string[];
    groupIds: string[];
}

export interface RuleActor {
    id: string;
    name: string;
    email: string;
}

export interface AdminRule {
    id: string;
    no: number;
    name: string;
    rule: string;
    detectedIntent: string;
    intentStatus: IntentStatus;
    isDefault: boolean;
    isActive: boolean;
    note: string;
    members: RuleMembers;
    violationCount: number;
    createdBy: RuleActor | null;
    updatedBy: RuleActor | null;
    createdAt: string;
    updatedAt: string;
}

export interface FilterOption {
    id: string;
    label: string;
    detail?: string;
}

export const RULE_NAME_MAX = 120;
export const RULE_TEXT_MAX = 2000;
export const RULE_NOTE_MAX = 500;

const asText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const asNumber = (value: unknown, fallback = 0): number => {
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
};
const asIds = (value: unknown): string[] =>
    Array.isArray(value) ? value.map((item) => asText(item)).filter(Boolean) : [];

export const apiErrorMessage = (response: any, fallback: string): string =>
    response?.data?.error || response?.error || response?.data?.message || response?.message || fallback;

export const isSuccess = (response: any): boolean => {
    const status = Number(response?.statusCode);
    return !response?.statusCode || status === 200 || status === 201;
};

export const readId = (raw: any): string => asText(raw?.id) || asText(raw?._id);

const normalizeUser = (raw: any): RuleMemberUser | null => {
    const id = readId(raw) || asText(raw?.userId);
    if (!id) return null;
    const name = asText(raw?.name);
    const email = asText(raw?.email);
    return {
        id,
        name: name || email || 'User',
        email,
        initial: (asText(raw?.initial) || name || email || 'U').charAt(0).toUpperCase(),
    };
};

const normalizeGroup = (raw: any): RuleMemberGroup | null => {
    const id = readId(raw);
    if (!id) return null;
    return {
        id,
        name: asText(raw?.name) || 'Group',
        memberCount: asNumber(raw?.memberCount ?? raw?.membersCount),
    };
};

const normalizeActor = (raw: any): RuleActor | null => {
    if (!raw || typeof raw !== 'object') return null;
    const id = readId(raw);
    const name = asText(raw?.name);
    const email = asText(raw?.email);
    if (!id && !name && !email) return null;
    return { id, name: name || email || 'Admin', email };
};

const normalizeMembers = (raw: any): RuleMembers => {
    const users = (Array.isArray(raw?.users) ? raw.users : [])
        .map(normalizeUser)
        .filter((user: RuleMemberUser | null): user is RuleMemberUser => !!user);
    const groups = (Array.isArray(raw?.groups) ? raw.groups : [])
        .map(normalizeGroup)
        .filter((group: RuleMemberGroup | null): group is RuleMemberGroup => !!group);
    const userIds = asIds(raw?.userIds);
    const groupIds = asIds(raw?.groupIds);
    return {
        appliesToAll: raw?.appliesToAll === true,
        total: asNumber(raw?.total, users.length + groups.length),
        users,
        groups,
        userIds: userIds.length ? userIds : users.map((user: RuleMemberUser) => user.id),
        groupIds: groupIds.length ? groupIds : groups.map((group: RuleMemberGroup) => group.id),
    };
};

const readIntentStatus = (value: unknown): IntentStatus =>
    value === 'failed' || value === 'pending' ? value : 'ready';

export const normalizeRule = (raw: any, index = 0): AdminRule | null => {
    const id = readId(raw);
    if (!id) return null;
    return {
        id,
        no: asNumber(raw?.no, index + 1),
        name: asText(raw?.name),
        rule: asText(raw?.rule),
        detectedIntent: asText(raw?.detectedIntent),
        intentStatus: readIntentStatus(raw?.intentStatus),
        isDefault: raw?.isDefault === true,
        isActive: raw?.isActive !== false,
        note: asText(raw?.note),
        members: normalizeMembers(raw?.members),
        violationCount: asNumber(raw?.violationCount),
        createdBy: normalizeActor(raw?.createdBy),
        updatedBy: normalizeActor(raw?.updatedBy),
        createdAt: asText(raw?.createdAt),
        updatedAt: asText(raw?.updatedAt),
    };
};

/** The rule from GET/POST/PUT /rules/:id. Accepts `data` or `data.rule`. */
export const readRule = (response: any): AdminRule | null => {
    const data = response?.data;
    if (!data || typeof data !== 'object') return null;
    const source = data.rule && typeof data.rule === 'object' ? data.rule : data;
    return normalizeRule(source);
};

export const readRuleList = (response: any): {
    rules: AdminRule[];
    total: number;
    totalPages: number;
} => {
    const data = response?.data ?? {};
    const rules = (Array.isArray(data.rules) ? data.rules : [])
        .map((raw: any, index: number) => normalizeRule(raw, index))
        .filter((rule: AdminRule | null): rule is AdminRule => !!rule);
    const total = asNumber(data.total, rules.length);
    const limit = asNumber(data.limit, 10) || 10;
    return {
        rules,
        total,
        totalPages: Math.max(1, asNumber(data.totalPages, Math.ceil(total / limit) || 1)),
    };
};

const readActorOptions = (value: unknown): FilterOption[] =>
    (Array.isArray(value) ? value : [])
        .map((raw: any): FilterOption | null => {
            const actor = normalizeActor(raw);
            if (!actor?.id) return null;
            return { id: actor.id, label: actor.name, detail: actor.email || undefined };
        })
        .filter((option): option is FilterOption => !!option);

/** GET /rules/filters → creator and updater options. */
export const readRuleFilters = (response: any) => {
    const data = response?.data ?? {};
    return {
        createdBy: readActorOptions(data.createdBy ?? data.creators),
        updatedBy: readActorOptions(data.updatedBy ?? data.updaters),
    };
};

export const readDetectedIntent = (response: any): string =>
    asText(response?.data?.detectedIntent) || asText(response?.data?.rule?.detectedIntent);

/** ISO timestamp → DD-MM-YYYY, or '' when it can't be read. */
export const displayDay = (value: string): string => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    return `${dd}-${mm}-${date.getFullYear()}`;
};

/** Local Date → YYYY-MM-DD for the API. */
export const toApiDay = (date: Date): string => {
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${mm}-${dd}`;
};

/** YYYY-MM-DD → DD-MM-YYYY for chips. */
export const apiDayToDisplay = (value: string): string => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    return match ? `${match[3]}-${match[2]}-${match[1]}` : value;
};

export const parseApiDay = (value: string): Date | null => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
};

/** "gmail.com" → "Gmail", as in the design's domain chips. */
export const prettyDomainLabel = (domain: string): string => {
    const base = domain.split('.')[0] || domain;
    return base ? base.charAt(0).toUpperCase() + base.slice(1) : domain;
};

/* ---------- Rule violations ---------- */

export interface ViolationParty {
    name: string;
    email: string;
    isMember: boolean;
    memberId: string | null;
}

export interface ViolationMember {
    id: string;
    name: string;
    email: string;
    initial: string;
    role: 'sender' | 'recipient';
}

export interface ViolationAttachment {
    id: string;
    filename: string;
    contentType: string;
    size: number;
    downloadUrl: string;
}

export interface RuleViolation {
    no: number;
    id: string;
    ruleId: string;
    emailId: string;
    ownerId: string;
    direction: 'sent' | 'received';
    member: ViolationMember | null;
    fromParty: ViolationParty | null;
    recipient: ViolationParty | null;
    recipients: ViolationParty[];
    moreRecipients: number;
    subject: string;
    reason: string;
    snippet: string;
    date: string;
    activityLabel: string;
    outsideDomainLabels: string[];
    /** Detail fields, filled after GET /rules/:id/violations/:violationId. */
    detailLoaded: boolean;
    fromList: ViolationParty[];
    toList: ViolationParty[];
    ccList: ViolationParty[];
    bccList: ViolationParty[];
    body: string;
    bodyText: string;
    attachments: ViolationAttachment[];
    attachmentsSize: number;
    isStored: boolean;
}

export interface ViolationGroup {
    rule: AdminRule;
    emails: RuleViolation[];
    total: number;
    page: number;
    totalPages: number;
}

const normalizeParty = (raw: any): ViolationParty | null => {
    if (!raw || typeof raw !== 'object') return null;
    const email = asText(raw.email);
    const name = asText(raw.name);
    if (!email && !name) return null;
    return {
        name: name && name.toLowerCase() !== email.toLowerCase() ? name : '',
        email,
        isMember: raw.isMember === true,
        memberId: asText(raw.memberId) || null,
    };
};

const partyArray = (value: unknown): ViolationParty[] =>
    (Array.isArray(value) ? value : [])
        .map(normalizeParty)
        .filter((party): party is ViolationParty => !!party);

const normalizeViolationMember = (raw: any): ViolationMember | null => {
    if (!raw || typeof raw !== 'object') return null;
    const name = asText(raw.name);
    const email = asText(raw.email);
    if (!name && !email) return null;
    return {
        id: readId(raw),
        name: name || email,
        email,
        initial: (asText(raw.initial) || name || email || '?').charAt(0).toUpperCase(),
        role: raw.role === 'recipient' ? 'recipient' : 'sender',
    };
};

const normalizeAttachment = (raw: any, index: number): ViolationAttachment | null => {
    if (!raw || typeof raw !== 'object') return null;
    const filename = asText(raw.filename);
    return {
        id: asText(raw.id) || `attachment-${index}`,
        filename: filename || `attachment-${index + 1}`,
        contentType: asText(raw.contentType),
        size: asNumber(raw.size),
        downloadUrl: asText(raw.downloadUrl),
    };
};

export const normalizeViolation = (raw: any, index = 0): RuleViolation => {
    const attachments = (Array.isArray(raw?.attachments) ? raw.attachments : [])
        .map(normalizeAttachment)
        .filter((item: ViolationAttachment | null): item is ViolationAttachment => !!item);
    const hasDetail = raw?.body !== undefined || raw?.bodyText !== undefined || raw?.fromList !== undefined;
    return {
        no: asNumber(raw?.no, index + 1),
        id: readId(raw) || `violation-${index}`,
        ruleId: asText(raw?.ruleId),
        emailId: asText(raw?.emailId),
        ownerId: asText(raw?.ownerId),
        direction: raw?.direction === 'received' ? 'received' : 'sent',
        member: normalizeViolationMember(raw?.member),
        fromParty: normalizeParty(raw?.fromParty),
        recipient: normalizeParty(raw?.recipient),
        recipients: partyArray(raw?.recipients),
        moreRecipients: Math.max(0, asNumber(raw?.moreRecipients)),
        subject: asText(raw?.subject),
        reason: asText(raw?.reason),
        snippet: asText(raw?.snippet),
        date: asText(raw?.date),
        activityLabel: asText(raw?.activityLabel),
        outsideDomainLabels: asIds(raw?.outsideDomainLabels),
        detailLoaded: hasDetail,
        fromList: partyArray(raw?.fromList),
        toList: partyArray(raw?.toList),
        ccList: partyArray(raw?.ccList),
        bccList: partyArray(raw?.bccList),
        body: typeof raw?.body === 'string' ? raw.body : '',
        bodyText: typeof raw?.bodyText === 'string' ? raw.bodyText : '',
        attachments,
        attachmentsSize: asNumber(raw?.attachmentsSize, attachments.reduce((sum: number, a: ViolationAttachment) => sum + a.size, 0)),
        isStored: raw?.isStored !== false,
    };
};

/** Merge the detail response into the row, keeping the row's list fields (no, etc.). */
export const mergeViolationDetail = (row: RuleViolation, raw: any): RuleViolation => {
    const detail = normalizeViolation(raw);
    return {
        ...row,
        fromList: detail.fromList,
        toList: detail.toList,
        ccList: detail.ccList,
        bccList: detail.bccList,
        body: detail.body,
        bodyText: detail.bodyText || row.snippet,
        attachments: detail.attachments,
        attachmentsSize: detail.attachmentsSize,
        isStored: detail.isStored,
        recipients: detail.recipients.length ? detail.recipients : row.recipients,
        detailLoaded: true,
    };
};

const readEmails = (value: unknown): RuleViolation[] =>
    (Array.isArray(value) ? value : []).map((raw, index) => normalizeViolation(raw, index));

const readPaging = (data: any, fallbackLimit: number, count: number) => {
    const total = asNumber(data?.total, count);
    const limit = asNumber(data?.limit, fallbackLimit) || fallbackLimit;
    return {
        total,
        page: Math.max(1, asNumber(data?.page, 1)),
        totalPages: Math.max(1, asNumber(data?.totalPages, Math.ceil(total / limit) || 1)),
    };
};

/** GET /rules/violations */
export const readViolationGroups = (response: any): {
    groups: ViolationGroup[];
    total: number;
    totalPages: number;
    totalViolations: number;
} => {
    const data = response?.data ?? {};
    const groups = (Array.isArray(data.groups) ? data.groups : [])
        .map((raw: any, index: number): ViolationGroup | null => {
            const rule = normalizeRule(raw?.rule, index);
            if (!rule) return null;
            const emails = readEmails(raw?.emails);
            return { rule, emails, ...readPaging(raw, 10, emails.length) };
        })
        .filter((group: ViolationGroup | null): group is ViolationGroup => !!group);
    const paging = readPaging(data, 10, groups.length);
    return {
        groups,
        total: paging.total,
        totalPages: paging.totalPages,
        totalViolations: asNumber(data.totalViolations),
    };
};

/** GET /rules/:id/violations */
export const readViolationPage = (response: any) => {
    const data = response?.data ?? {};
    const emails = readEmails(data.emails);
    return { emails, ...readPaging(data, 25, emails.length) };
};

/** ISO → "Aug 27, 2026, 4:30 PM" in local time. */
export const displayDateTime = (value: string): string => {
    if (!value) return '–';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '–';
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    }).format(date);
};
