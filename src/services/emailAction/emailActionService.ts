import { postData } from '../apiService';
import type { FlagBoxCounts } from '@utils/flagUtil';

interface ReadUnreadEmailsPayload {
    messageIds: string[];
    current_active_box: string;
    markAsRead: boolean;
}

interface DeleteEmailsPayload {
    messageIds: string[];
    current_active_box: string;
    isDraftMail: boolean;
}

interface MarkedAsLabelPayload {
    messageIds: string[];
    current_active_box: string;
    label: string;
}


interface MoveToFolderPayload {
    messageIds: string[];
    current_active_box: string;
    folder: string;
}

interface RefreshMailBoxPayload {
    current_active_box: string;
    lastEmailMessageId: string;
}

async function refreshMailBox(payload: RefreshMailBoxPayload) {
    try {
        const response = await postData('email/refresh-emails', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function readUnreadEmails(payload: ReadUnreadEmailsPayload) {
    try {
        const response = await postData('email/read-unread-emails', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function deleteEmails(payload: DeleteEmailsPayload) {
    try {
        const response = await postData('email/delete-emails', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function markedAsLabel(payload: MarkedAsLabelPayload) {
    try {
        const response = await postData('email/markedAsLabel', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function moveToFolder(payload: MoveToFolderPayload) {
    try {
        const response = await postData('email/moveToFolder', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function removeLabel(payload: MarkedAsLabelPayload) {
    try {
        const response = await postData('email/removeLabel', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

/**
 * Response data of /email/star and /email/important. Ids in failedMessageIds were
 * refused by the server; status is 502 only when every email failed.
 */
export interface FlagToggleResult {
    starred?: boolean;
    important?: boolean;
    updatedMessageIds?: string[];
    failedMessageIds?: string[];
    serverSynced?: boolean;
    counts?: FlagBoxCounts;
}

async function starEmails(payload: { messageIds: string[]; starred: boolean }) {
    try {
        return await postData('email/star', payload);
    } catch (error) {
        return error;
    }
}

async function markEmailsImportant(payload: { messageIds: string[]; important: boolean }) {
    try {
        return await postData('email/important', payload);
    } catch (error) {
        return error;
    }
}

export {
    starEmails,
    markEmailsImportant,
    refreshMailBox,
    readUnreadEmails,
    deleteEmails,
    markedAsLabel,
    moveToFolder,
    removeLabel
};