import type {
    CalendarShare,
    CalendarSharePermission,
    RecipientReason,
    RecipientType,
    ShareRecipientCheck,
    UserCalendar,
} from '@models/CalendarModels';
import type { ApiResponse } from '@models/Response';
import { deleteData, postData } from '../apiService';

interface AddCalendarPayload {
    name: string;
    color?: string;
}

interface EditCalendarPayload {
    calendarId: string;
    name?: string;
    color?: string;
}

interface DeleteCalendarPayload {
    calendarId: string;
}

interface GetCalendarsData {
    calendars: UserCalendar[];
}

interface CalendarMutationData {
    message: string;
    calendar: UserCalendar;
}

interface DeleteCalendarData {
    message: string;
    calendarId: string;
    movedToCalendarId: string;
}

interface ShareInviteItem {
    email: string;
    permission: CalendarSharePermission;
}

interface ShareCalendarPayload {
    calendarId: string;
    shares: ShareInviteItem[];
}

interface ShareCalendarResult {
    share?: CalendarShare;
    inviteSent?: boolean;
    updated?: boolean;
}

interface ShareCalendarError {
    email: string;
    error: string;
}

interface ShareCalendarData {
    results: ShareCalendarResult[];
    errors: ShareCalendarError[];
}

interface ListCalendarSharesPayload {
    calendarId: string;
}

interface ListCalendarSharesData {
    shares: CalendarShare[];
}

interface UpdateCalendarSharePayload {
    shareId: string;
    permission: CalendarSharePermission;
}

interface RevokeCalendarSharePayload {
    shareId: string;
}

async function getCalendars(): Promise<ApiResponse<GetCalendarsData>> {
    try {
        const response = await postData('calendar/get', {});
        return response;
    } catch (error: any) {
        console.error('Error fetching calendars:', error);
        return error;
    }
}

async function addCalendar(payload: AddCalendarPayload): Promise<ApiResponse<CalendarMutationData>> {
    try {
        const response = await postData('calendar/add', payload);
        return response;
    } catch (error: any) {
        console.error('Error creating calendar:', error);
        return error;
    }
}

async function editCalendar(payload: EditCalendarPayload): Promise<ApiResponse<CalendarMutationData>> {
    try {
        const response = await postData('calendar/edit', payload);
        return response;
    } catch (error: any) {
        console.error('Error editing calendar:', error);
        return error;
    }
}

async function deleteCalendar(payload: DeleteCalendarPayload): Promise<ApiResponse<DeleteCalendarData>> {
    try {
        const response = await deleteData('calendar/delete', payload);
        return response;
    } catch (error: any) {
        console.error('Error deleting calendar:', error);
        return error;
    }
}

async function shareCalendar(payload: ShareCalendarPayload): Promise<ApiResponse<ShareCalendarData>> {
    try {
        const response = await postData('calendar/share', payload);
        return response;
    } catch (error: any) {
        console.error('Error sharing calendar:', error);
        return error;
    }
}

async function listCalendarShares(
    payload: ListCalendarSharesPayload
): Promise<ApiResponse<ListCalendarSharesData>> {
    try {
        const response = await postData('calendar/share/list', payload);
        return response;
    } catch (error: any) {
        console.error('Error listing calendar shares:', error);
        return error;
    }
}

async function updateCalendarShare(
    payload: UpdateCalendarSharePayload
): Promise<ApiResponse<{ share?: CalendarShare; message?: string }>> {
    try {
        const response = await postData('calendar/share/update', payload);
        return response;
    } catch (error: any) {
        console.error('Error updating calendar share:', error);
        return error;
    }
}

async function revokeCalendarShare(
    payload: RevokeCalendarSharePayload
): Promise<ApiResponse<{ message?: string }>> {
    try {
        const response = await postData('calendar/share/revoke', payload);
        return response;
    } catch (error: any) {
        console.error('Error revoking calendar share:', error);
        return error;
    }
}

interface CheckShareRecipientPayload {
    calendarId: string;
    email: string;
}

/** Ask the server whether a recipient is internal (any permission) or external (view only). */
async function checkShareRecipient(
    payload: CheckShareRecipientPayload
): Promise<ApiResponse<ShareRecipientCheck>> {
    try {
        const response = await postData('calendar/share/check-recipient', payload);
        return response;
    } catch (error: any) {
        console.error('Error checking share recipient:', error);
        return error;
    }
}

/** Body of a 403 from share / share/update when Edit or Manage targets an external recipient. */
interface ExternalRecipientRejection {
    error: string;
    code: 'EXTERNAL_RECIPIENT_VIEW_ONLY';
    emails: Array<{
        email: string;
        requestedPermission: CalendarSharePermission;
        recipientType: RecipientType;
        reason: RecipientReason | null;
    }>;
}

const EXTERNAL_RECIPIENT_VIEW_ONLY = 'EXTERNAL_RECIPIENT_VIEW_ONLY';

/** Extract the external-recipient rejection from a failed share response, if that is what it is. */
function getExternalRecipientRejection(response: unknown): ExternalRecipientRejection | null {
    const outer = response as { code?: string; data?: { code?: string } } | null | undefined;
    if (outer?.data?.code === EXTERNAL_RECIPIENT_VIEW_ONLY) return outer.data as ExternalRecipientRejection;
    if (outer?.code === EXTERNAL_RECIPIENT_VIEW_ONLY) return outer as unknown as ExternalRecipientRejection;
    return null;
}

export {
    addCalendar,
    checkShareRecipient,
    getExternalRecipientRejection,
    deleteCalendar,
    editCalendar,
    getCalendars,
    listCalendarShares,
    revokeCalendarShare,
    shareCalendar,
    updateCalendarShare,
};
export type { ExternalRecipientRejection, ShareInviteItem };
