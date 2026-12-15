import { getData, postData } from '../apiService';
import type { ForwardStatus } from '@utils/ruleForwardUtil';

export type ForwardRequestFilterStatus = 'all' | ForwardStatus;

export interface ForwardApprovalRequestItem {
    ruleId: string;
    ruleName: string;
    ruleIsActive: boolean;
    user: {
        id: string;
        email: string;
        username: string;
    };
    forwardEmail: string;
    status: ForwardStatus;
    requestedAt: string | null;
    reviewedAt: string | null;
    reviewedBy: {
        id?: string;
        username?: string;
        email?: string;
        role?: string;
    } | null;
    rejectionReason: string;
    ruleCreatedAt: string | null;
    ruleUpdatedAt: string | null;
}

export interface ForwardApprovalCounts {
    pending: number;
    approved: number;
    rejected: number;
    total: number;
}

export interface GetForwardRequestsParams {
    status?: ForwardRequestFilterStatus;
    userId?: string;
    search?: string;
    page?: number;
    limit?: number;
}

/**
 * Lists user rule forwarding requests. Paths start with `admin/` so
 * `adminScope.ts` automatically routes org admins to `/org/admin/panel/...`.
 */
async function adminGetRuleForwardingRequests({
    status = 'all',
    userId,
    search,
    page = 1,
    limit = 20,
}: GetForwardRequestsParams = {}) {
    try {
        return await getData('admin/rule-forwarding', {
            params: {
                status,
                page,
                limit,
                ...(userId ? { userId } : {}),
                ...(search ? { search } : {}),
            },
        });
    } catch (error: any) {
        return error;
    }
}

async function adminApproveRuleForwarding(ruleId: string, email: string) {
    try {
        return await postData(`admin/rule-forwarding/${encodeURIComponent(ruleId)}/approve`, { email });
    } catch (error: any) {
        return error;
    }
}

async function adminRejectRuleForwarding(ruleId: string, email: string, reason = '') {
    try {
        return await postData(`admin/rule-forwarding/${encodeURIComponent(ruleId)}/reject`, {
            email,
            reason,
        });
    } catch (error: any) {
        return error;
    }
}

export {
    adminGetRuleForwardingRequests,
    adminApproveRuleForwarding,
    adminRejectRuleForwarding,
};
