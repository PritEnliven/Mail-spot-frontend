
import { isOrgAdminApiMode } from '@utils/adminScope';
import { deleteData, getData, postData, putData } from '../apiService';

interface loginPayload {
    username: string;
    password: string;
    role?: "admin";
}

interface ChangePasswordPayload {
    userId: string;
    password: string;
}

interface loginAdminAsUserPayload {
    userId: string;
}

interface getAdminSettingsPayload {
    isAdmin: boolean
    userId: string | null;
    role: string;
}

interface adminSaveSettingsPayload {
    fileSize: number,
    allowedFileTypes: string[],
    sendToOutsideDomain: boolean
    receiveFromOutsideDomain: boolean
    both: boolean
    aiFeatures: boolean
    isAdmin: boolean
    userId?: string | null
    status: boolean | true
    timeZone?: string
    standardHours?: StandardHoursConfig
    password?: string
    aiRulePrompt?: string
}

async function adminLogin(payload: loginPayload) {
    payload.role = "admin";
    try {
        const response = await postData('admin/login', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

interface GetUserListParams {
    page: number;
    limit: number;
    /** true = only users with hours enabled; false = without hours; omit = all */
    standardHoursEnabled?: boolean;
    search?: string;
}

interface AdminListParams {
    search?: string;
    page?: number;
    limit?: number;
}

interface AdminGroupWritePayload {
    name?: string;
    memberIds?: string[];
    prompt?: string;
    excludedUserIds?: string[];
    includeFutureMembers?: boolean;
}

interface CreateAdminGroupPayload {
    name: string;
    memberIds?: string[];
    prompt: string;
    includeFutureMembers?: boolean;
    excludedUserIds?: string[];
}

interface ApplyAiGroupRulePayload {
    prompt: string;
    groupIds: string[];
    excludedUserIds?: string[];
    includeFutureMembers?: boolean;
}

interface PreviewAiGroupRulePayload {
    groupIds: string[];
    excludedUserIds?: string[];
}

type OutsideMailType = 'all' | 'sent' | 'received';
type OutOfHoursMailType = 'sent' | 'received' | 'all';

interface StandardHoursDay {
    day: number;
    start: string;
    end: string;
}

interface StandardHoursConfig {
    enabled: boolean;
    days?: StandardHoursDay[];
}

interface SaveUserStandardHoursPayload {
    userId: string;
    timeZone?: string;
    standardHours: StandardHoursConfig;
}

interface GetOutsideMailUsersParams {
    search?: string;
    page?: number;
    limit?: number;
}

interface GetAiRuleUsersParams {
    search?: string;
    page?: number;
    limit?: number;
    groupName?: string;
    violations?: number;
    minViolations?: number;
    maxViolations?: number;
}

interface GetOutsideMailParams {
    userId?: string;
    type?: OutsideMailType;
    search?: string;
    page?: number;
    limit?: number;
    domain?: string;
    domains?: string[];
    address?: string;
    fromAddresses?: string[];
    toAddresses?: string[];
    subject?: string;
    startDate?: string;
    endDate?: string;
}

interface GetAiRuleMailParams {
    userId: string;
    search?: string;
    page?: number;
    limit?: number;
    subject?: string;
    email?: string;
    startDate?: string;
    endDate?: string;
}

interface GetOutOfHoursMailParams {
    userId?: string;
    type?: OutOfHoursMailType;
    search?: string;
    page?: number;
    limit?: number;
    domains?: string[];
    fromAddresses?: string[];
    toAddresses?: string[];
    subject?: string;
    startDate?: string;
    endDate?: string;
}

async function adminGetUserList({ page, limit, standardHoursEnabled, search }: GetUserListParams) {
    try {
        const response = await getData('admin/getUserList', {
            params: {
                page,
                limit,
                ...(standardHoursEnabled === undefined
                    ? {}
                    : { standardHoursEnabled }),
                ...(search ? { search } : {}),
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function resetPasswordByAdmin(payload: ChangePasswordPayload) {
    try {
        const response = await postData('admin/changePassword', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}
async function loginAdminAsUser(payload: loginAdminAsUserPayload) {
    try {
        if (isOrgAdminApiMode()) {
            const response = await postData('admin/loginAdminAsUser', payload);
            return response;
        }
        const adminToken = localStorage.getItem('adminToken');
        if (!adminToken) {
            return {
                statusCode: 401,
                message: 'Admin session expired. Please log in again.',
            };
        }
        const response = await postData('admin/loginAdminAsUser', payload, {
            headers: {
                Authorization: `Bearer ${adminToken}`,
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function getAdminSettings(payload: getAdminSettingsPayload) {
    try {
        const headers: Record<string, string> = {
            role: payload.role,
        };
        // Omit userId for default settings. Sending null becomes the header
        // string "null", and the API then looks up a user that does not exist.
        if (payload.userId) {
            headers.userId = payload.userId;
        }
        const response = await getData('admin/getAdminSettings', { headers });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminSaveSettings(payload: adminSaveSettingsPayload) {
    try {
        const response = await postData('admin/saveSettings', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetOutsideMailUsers({ search, page = 1, limit = 50 }: GetOutsideMailUsersParams = {}) {
    try {
        const response = await getData('admin/getOutsideMailUsers', {
            params: {
                ...(search ? { search } : {}),
                page,
                limit,
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetOutsideMail({
    userId,
    type = 'all',
    search = '',
    page = 1,
    limit = 25,
    domain,
    domains,
    address,
    fromAddresses,
    toAddresses,
    subject,
    startDate,
    endDate,
}: GetOutsideMailParams = {}) {
    try {
        const domainValue = (domains?.length ? domains : (domain ? [domain] : []))
            .map((item) => String(item || '').trim())
            .filter(Boolean)
            .join(',');
        const fromValue = (fromAddresses || [])
            .map((item) => String(item || '').trim())
            .filter(Boolean)
            .join(',');
        const toValue = (toAddresses || [])
            .map((item) => String(item || '').trim())
            .filter(Boolean)
            .join(',');

        const response = await getData('admin/getOutsideMail', {
            params: {
                ...(userId ? { userId } : {}),
                type,
                search,
                page,
                limit,
                ...(domainValue ? { domains: domainValue } : {}),
                ...(address ? { address } : {}),
                ...(fromValue ? { fromAddresses: fromValue } : {}),
                ...(toValue ? { toAddresses: toValue } : {}),
                ...(subject ? { subject } : {}),
                ...(startDate ? { startDate } : {}),
                ...(endDate ? { endDate } : {}),
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetOutsideMailEmail(userId: string | undefined, id: string) {
    try {
        const response = await getData('admin/getOutsideMailEmail', {
            params: {
                ...(userId ? { userId } : {}),
                id,
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetOutsideMailAttachment({
    userId,
    id,
    attachmentId,
}: {
    userId: string;
    id: string;
    attachmentId: string;
}) {
    try {
        const data = await getData('admin/getOutsideMailAttachment', {
            params: { userId, id, attachmentId },
            responseType: 'blob',
        });
        if (!(data instanceof Blob)) {
            return { success: false, message: 'Attachment download failed.', statusCode: 500 };
        }
        if (data.type.includes('application/json') || data.type.includes('text/json')) {
            try {
                const text = await data.text();
                const parsed = JSON.parse(text);
                return {
                    success: false,
                    message: parsed?.error || parsed?.message || 'Attachment download failed.',
                    statusCode: parsed?.statusCode || 400,
                };
            } catch {
                return { success: false, message: 'Attachment download failed.', statusCode: 400 };
            }
        }
        return { success: true, blob: data };
    } catch (error: any) {
        return {
            success: false,
            message: error?.message || 'Attachment download failed.',
            statusCode: error?.statusCode || 500,
        };
    }
}

async function deleteUser(userId: string) {
    try {
        const response = await postData('admin/deleteUser', { userId });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetUserStandardHours(userId: string) {
    try {
        const response = await getData('admin/getUserStandardHours', {
            params: { userId },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminSaveUserStandardHours(payload: SaveUserStandardHoursPayload) {
    try {
        const response = await postData('admin/saveUserStandardHours', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetAiRuleUsers({
    search,
    page = 1,
    limit = 50,
    groupName,
    violations,
    minViolations,
    maxViolations,
}: GetAiRuleUsersParams = {}) {
    try {
        const response = await getData('admin/getAiRuleUsers', {
            params: {
                ...(search ? { search } : {}),
                ...(groupName ? { groupName } : {}),
                ...(typeof violations === 'number' && Number.isFinite(violations) ? { violations } : {}),
                ...(typeof minViolations === 'number' && Number.isFinite(minViolations) ? { minViolations } : {}),
                ...(typeof maxViolations === 'number' && Number.isFinite(maxViolations) ? { maxViolations } : {}),
                page,
                limit,
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetAiRuleMail({
    userId,
    search = '',
    page = 1,
    limit = 25,
    subject,
    email,
    startDate,
    endDate,
}: GetAiRuleMailParams) {
    try {
        const response = await getData('admin/getAiRuleMail', {
            params: {
                userId,
                search,
                page,
                limit,
                ...(subject ? { subject } : {}),
                ...(email ? { email } : {}),
                ...(startDate ? { startDate } : {}),
                ...(endDate ? { endDate } : {}),
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetAiRuleMailEmail(userId: string, id: string) {
    try {
        const response = await getData('admin/getAiRuleMailEmail', {
            params: { userId, id },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

const joinParamValues = (values: string[] | undefined): string =>
    (values || [])
        .map((item) => String(item || '').trim())
        .filter(Boolean)
        .join(',');

async function adminGetOutOfHoursMail({
    userId,
    type = 'all',
    search = '',
    page = 1,
    limit = 25,
    domains,
    fromAddresses,
    toAddresses,
    subject,
    startDate,
    endDate,
}: GetOutOfHoursMailParams = {}) {
    try {
        const domainValue = joinParamValues(domains);
        const fromValue = joinParamValues(fromAddresses);
        const toValue = joinParamValues(toAddresses);

        const response = await getData('admin/getOutOfHoursMail', {
            params: {
                ...(userId ? { userId } : {}),
                type,
                search,
                page,
                limit,
                ...(domainValue ? { domains: domainValue } : {}),
                ...(fromValue ? { fromAddresses: fromValue } : {}),
                ...(toValue ? { toAddresses: toValue } : {}),
                ...(subject ? { subject } : {}),
                ...(startDate ? { startDate } : {}),
                ...(endDate ? { endDate } : {}),
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetGroups({ search, page = 1, limit = 50 }: AdminListParams = {}) {
    try {
        const response = await getData('admin/groups', {
            params: {
                ...(search ? { search } : {}),
                page,
                limit,
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminCreateGroup(payload: CreateAdminGroupPayload) {
    try {
        const response = await postData('admin/groups', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetGroup(id: string) {
    try {
        const response = await getData(`admin/groups/${encodeURIComponent(id)}`);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminUpdateGroup(id: string, payload: AdminGroupWritePayload) {
    try {
        const response = await putData(`admin/groups/${encodeURIComponent(id)}`, payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminDeleteGroup(id: string) {
    try {
        const response = await deleteData(`admin/groups/${encodeURIComponent(id)}`, {});
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminAddGroupMembers(id: string, memberIds: string[]) {
    try {
        const response = await postData(`admin/groups/${encodeURIComponent(id)}/members`, { memberIds });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminRemoveGroupMembers(id: string, memberIds: string[]) {
    try {
        const response = await deleteData(`admin/groups/${encodeURIComponent(id)}/members`, { memberIds });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminPreviewAiGroupRule(payload: PreviewAiGroupRulePayload) {
    try {
        const response = await postData('admin/aiGroupRule/preview', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminApplyAiGroupRule(payload: ApplyAiGroupRulePayload) {
    try {
        const response = await postData('admin/aiGroupRule/apply', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetAiGroupRule() {
    try {
        const response = await getData('admin/aiGroupRule');
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminDeleteAiGroupRule(id: string) {
    try {
        const response = await deleteData(`admin/aiGroupRule/${encodeURIComponent(id)}`, {});
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminSearchAiGroupExcludeUsers({ search, limit = 20 }: { search?: string; limit?: number } = {}) {
    try {
        const response = await getData('admin/aiGroupRule/excludeUsers', {
            params: {
                ...(search ? { search } : {}),
                limit,
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetAiGroupRuleGroups({ search, page = 1, limit = 50 }: AdminListParams = {}) {
    try {
        const response = await getData('admin/aiGroupRule/groups', {
            params: {
                ...(search ? { search } : {}),
                page,
                limit,
            },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetAiGroupRuleMail({
    groupId,
    search = '',
    page = 1,
    limit = 25,
}: { groupId: string; search?: string; page?: number; limit?: number }) {
    try {
        const response = await getData('admin/aiGroupRule/mail', {
            params: { groupId, search, page, limit },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetAiGroupRuleMailEmail(userId: string, id: string) {
    try {
        const response = await getData('admin/aiGroupRule/mailEmail', {
            params: { userId, id },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function adminGetOutOfHoursMailEmail(userId: string | undefined, id: string) {
    try {
        const response = await getData('admin/getOutOfHoursMailEmail', {
            params: { ...(userId ? { userId } : {}), id },
        });
        return response;
    } catch (error: any) {
        return error;
    }
}


export {
    adminAddGroupMembers,
    adminApplyAiGroupRule,
    adminCreateGroup,
    adminDeleteAiGroupRule,
    adminDeleteGroup,
    adminGetAiGroupRule,
    adminGetAiGroupRuleGroups,
    adminGetAiGroupRuleMail,
    adminGetAiGroupRuleMailEmail,
    adminGetAiRuleMail,
    adminGetAiRuleMailEmail,
    adminGetAiRuleUsers,
    adminGetGroup,
    adminGetGroups,
    adminPreviewAiGroupRule,
    adminRemoveGroupMembers,
    adminSearchAiGroupExcludeUsers,
    adminUpdateGroup,
    adminGetOutOfHoursMail,
    adminGetOutOfHoursMailEmail,
    adminGetOutsideMail,
    adminGetOutsideMailAttachment,
    adminGetOutsideMailEmail,
    adminGetOutsideMailUsers,
    adminGetUserList,
    adminGetUserStandardHours,
    adminLogin,
    adminSaveSettings,
    adminSaveUserStandardHours,
    deleteUser,
    getAdminSettings,
    loginAdminAsUser,
    resetPasswordByAdmin,
};
export type {
    ApplyAiGroupRulePayload,
    OutOfHoursMailType,
    OutsideMailType,
    PreviewAiGroupRulePayload,
    SaveUserStandardHoursPayload,
    StandardHoursConfig,
    StandardHoursDay,
};
