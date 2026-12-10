import { deleteData, getData, postData, putData } from '../apiService';

/**
 * Admin "Rule" tab API. Paths start with admin/ so the request goes to
 * /org/admin/panel/... when the workspace admin panel is open (see adminScope).
 */

/** Violations page tab. Rules themselves always apply to mail members send. */
export type ViolationType = 'all' | 'sent' | 'received';
export type RuleSortBy = 'createdAt' | 'updatedAt' | 'name';
export type RuleSortOrder = 'asc' | 'desc';

export interface GetRulesParams {
    search?: string;
    domains?: string[];
    memberIds?: string[];
    createdBy?: string[];
    updatedBy?: string[];
    startDate?: string;
    endDate?: string;
    isDefault?: boolean;
    sortBy?: RuleSortBy;
    sortOrder?: RuleSortOrder;
    page?: number;
    limit?: number;
}

export interface RuleWritePayload {
    name?: string;
    rule?: string;
    isDefault?: boolean;
    memberIds?: string[];
    groupIds?: string[];
    note?: string;
    isActive?: boolean;
}

const joinValues = (values?: string[]): string =>
    (values ?? []).map((value) => value.trim()).filter(Boolean).join(',');

const ruleUrl = (id: string, suffix = '') => `admin/rules/${encodeURIComponent(id)}${suffix}`;

async function adminGetRules({
    search,
    domains,
    memberIds,
    createdBy,
    updatedBy,
    startDate,
    endDate,
    isDefault,
    sortBy,
    sortOrder,
    page = 1,
    limit = 10,
}: GetRulesParams = {}) {
    try {
        const domain = joinValues(domains);
        const members = joinValues(memberIds);
        const creators = joinValues(createdBy);
        const updaters = joinValues(updatedBy);
        return await getData('admin/rules', {
            params: {
                page,
                limit,
                ...(search ? { search } : {}),
                ...(domain ? { domain } : {}),
                ...(members ? { memberIds: members } : {}),
                ...(creators ? { createdBy: creators } : {}),
                ...(updaters ? { updatedBy: updaters } : {}),
                ...(startDate ? { startDate } : {}),
                ...(endDate ? { endDate } : {}),
                ...(isDefault !== undefined ? { isDefault } : {}),
                ...(sortBy ? { sortBy } : {}),
                ...(sortOrder ? { sortOrder } : {}),
            },
        });
    } catch (error: any) {
        return error;
    }
}

async function adminGetRuleFilters() {
    try {
        return await getData('admin/rules/filters');
    } catch (error: any) {
        return error;
    }
}

async function adminDetectRuleIntent(rule: string) {
    try {
        return await postData('admin/rules/intent', { rule });
    } catch (error: any) {
        return error;
    }
}

async function adminCreateRule(payload: RuleWritePayload) {
    try {
        return await postData('admin/rules', payload);
    } catch (error: any) {
        return error;
    }
}

async function adminGetRule(id: string) {
    try {
        return await getData(ruleUrl(id));
    } catch (error: any) {
        return error;
    }
}

async function adminUpdateRule(id: string, payload: RuleWritePayload) {
    try {
        return await putData(ruleUrl(id), payload);
    } catch (error: any) {
        return error;
    }
}

async function adminDeleteRule(id: string) {
    try {
        return await deleteData(ruleUrl(id), {});
    } catch (error: any) {
        return error;
    }
}

async function adminRedetectRuleIntent(id: string) {
    try {
        return await postData(ruleUrl(id, '/intent'), {});
    } catch (error: any) {
        return error;
    }
}

export interface ViolationFilters {
    type?: ViolationType;
    search?: string;
    domains?: string[];
    from?: string[];
    to?: string[];
    startDate?: string;
    endDate?: string;
}

const browserTimeZone = (): string => {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
        return '';
    }
};

const violationParams = ({ type = 'all', search, domains, from, to, startDate, endDate }: ViolationFilters) => {
    const domain = joinValues(domains);
    const fromValue = joinValues(from);
    const toValue = joinValues(to);
    const timeZone = startDate || endDate ? browserTimeZone() : '';
    return {
        type,
        ...(search ? { search } : {}),
        ...(domain ? { domain } : {}),
        ...(fromValue ? { from: fromValue } : {}),
        ...(toValue ? { to: toValue } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
        ...(timeZone ? { timeZone } : {}),
    };
};

/** GET /rules/violations: one group per rule, each with its first page of emails. */
async function adminGetRuleViolationGroups(
    filters: ViolationFilters & { page?: number; limit?: number; emailLimit?: number; ruleIds?: string[] } = {},
) {
    const { page = 1, limit = 10, emailLimit = 10, ruleIds, ...rest } = filters;
    try {
        const rules = joinValues(ruleIds);
        return await getData('admin/rules/violations', {
            params: {
                ...violationParams(rest),
                page,
                limit,
                emailLimit,
                ...(rules ? { ruleIds: rules } : {}),
            },
        });
    } catch (error: any) {
        return error;
    }
}

/** GET /rules/:id/violations: more emails of one rule. */
async function adminGetRuleViolations(
    id: string,
    filters: ViolationFilters & { page?: number; limit?: number } = {},
) {
    const { page = 1, limit = 25, ...rest } = filters;
    try {
        return await getData(ruleUrl(id, '/violations'), {
            params: { ...violationParams(rest), page, limit },
        });
    } catch (error: any) {
        return error;
    }
}

/** GET /rules/:id/violations/:violationId: one email with body and attachments. */
async function adminGetRuleViolation(id: string, violationId: string, type: ViolationType = 'all') {
    try {
        return await getData(ruleUrl(id, `/violations/${encodeURIComponent(violationId)}`), {
            params: { type },
        });
    } catch (error: any) {
        return error;
    }
}

/**
 * Download an attachment from the `downloadUrl` the violation detail returns
 * (/admin/getOutsideMailAttachment?...). The api client rewrites the admin/
 * prefix to the workspace base path when needed.
 */
async function adminDownloadRuleAttachment(downloadUrl: string) {
    try {
        const path = downloadUrl.replace(/^https?:\/\/[^/]+/i, '').replace(/^\//, '');
        const data = await getData(path, { responseType: 'blob' });
        if (!(data instanceof Blob)) {
            return { success: false, message: 'Attachment download failed.' };
        }
        if (data.type.includes('json')) {
            try {
                const parsed = JSON.parse(await data.text());
                return { success: false, message: parsed?.error || parsed?.data?.error || parsed?.message || 'Attachment download failed.' };
            } catch {
                return { success: false, message: 'Attachment download failed.' };
            }
        }
        return { success: true, blob: data };
    } catch (error: any) {
        return { success: false, message: error?.data?.error || error?.message || 'Attachment download failed.' };
    }
}

async function adminGetRuleHistory(id: string, { page = 1, limit = 50 }: { page?: number; limit?: number } = {}) {
    try {
        return await getData(ruleUrl(id, '/history'), { params: { page, limit } });
    } catch (error: any) {
        return error;
    }
}

export {
    adminCreateRule,
    adminGetRuleHistory,
    adminDeleteRule,
    adminDetectRuleIntent,
    adminDownloadRuleAttachment,
    adminGetRule,
    adminGetRuleFilters,
    adminGetRules,
    adminGetRuleViolation,
    adminGetRuleViolationGroups,
    adminGetRuleViolations,
    adminRedetectRuleIntent,
    adminUpdateRule,
};
