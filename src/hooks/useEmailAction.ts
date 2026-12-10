import { useState } from 'react';
import { useMailData } from '../context/index';
import { deleteEmails, readUnreadEmails } from '../services/emailAction/emailActionService';
import { verifyBoxName } from '@utils/emailUtil';
import { groupMessageIdsByFolder, isFlagBoxName } from '@utils/flagUtil';

/**
 * Runs one request per folder. Inside Starred / Important each email's real folder
 * (boxName[0]) is sent as current_active_box; elsewhere it is the open box.
 * Returns the ids that succeeded and a response to hand back to callers:
 * the first failure if any group failed, otherwise the last success.
 */
async function runPerFolder(
    groups: Array<{ folder: string; messageIds: string[] }>,
    send: (folder: string, messageIds: string[]) => Promise<any>,
) {
    const results = await Promise.all(
        groups.map(async ({ folder, messageIds }) => {
            let response: any;
            try {
                response = await send(folder, messageIds);
            } catch (error) {
                response = error;
            }
            return { folder, messageIds, response, ok: response?.statusCode === 200 };
        })
    );
    const succeeded = results.filter((r) => r.ok);
    const failure = results.find((r) => !r.ok);
    return {
        succeeded,
        succeededIds: succeeded.flatMap((r) => r.messageIds),
        response: failure?.response ?? results[results.length - 1]?.response,
    };
}

export function useEmailAction() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { boxName, updateEmailReadState, updateBoxCount, emails, setEmailDetailSelected, activeEmailMessageId, setActiveEmailMessageId, deleteEmailState, fetchEmails, mailListPage } = useMailData();

    const setReadState = async (messageIds: string[], markAsRead: boolean) => {
        const groups = groupMessageIdsByFolder(messageIds, emails, boxName);
        const { succeeded, succeededIds, response } = await runPerFolder(groups, (folder, ids) =>
            readUnreadEmails({ messageIds: ids, current_active_box: folder, markAsRead })
        );
        if (succeededIds.length === 0) return response;

        const changes = (ids: string[]) =>
            emails.filter(email => ids.includes(email.messageId) && email.isSeen !== markAsRead).length;
        const sign = markAsRead ? -1 : 1;

        updateEmailReadState(succeededIds, markAsRead);
        updateBoxCount(boxName, sign * changes(succeededIds), 0);
        // Flag views mirror real folders: keep those badges in step too.
        if (isFlagBoxName(boxName)) {
            succeeded.forEach(({ folder, messageIds: ids }) => {
                updateBoxCount(folder, sign * changes(ids), 0);
            });
        }
        return response;
    };

    const markAsRead = async (messageIds: string[]) => {
        setLoading(true);
        setError(null);
        try {
            return await setReadState(messageIds, true);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to mark as read');
            throw err;
        } finally {
            setLoading(false);
        }
    }

    const markAsUnread = async (messageIds: string[]) => {
        setLoading(true);
        setError(null);
        try {
            return await setReadState(messageIds, false);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to mark as unread');
            throw err;
        } finally {
            setLoading(false);
        }
    }

    const deleteEmail = async (messageIds: string[], isDraftMail = false) => {
        setLoading(true);
        setError(null);
        try {
            const isDraftBox = isDraftMail || verifyBoxName(boxName, 'draft');
            const isFlagView = isFlagBoxName(boxName);
            // isTotal boxes show totalCount; local list removal often races ahead of
            // emailDeleted, so the socket path finds no rows and skips the decrement.
            // Update sidebar locally for those boxes. deleteEmailState is idempotent
            // against the live list, so a later socket event won't double-decrement.
            const shouldUpdateSidebarLocally =
                isDraftBox
                || verifyBoxName(boxName, 'junk')
                || verifyBoxName(boxName, 'spam')
                || verifyBoxName(boxName, 'trash');

            const groups = groupMessageIdsByFolder(messageIds, emails, boxName);
            const { succeeded, succeededIds, response } = await runPerFolder(groups, (folder, ids) =>
                deleteEmails({
                    messageIds: ids,
                    current_active_box: folder,
                    isDraftMail: isFlagView ? verifyBoxName(folder, 'draft') : isDraftBox,
                })
            );

            if (succeededIds.length > 0) {
                const remainingEmails = emails.filter(email => !succeededIds.includes(email.messageId));
                deleteEmailState(succeededIds, !shouldUpdateSidebarLocally);

                // Flag views: the emails also left their real folders.
                if (isFlagView) {
                    succeeded.forEach(({ folder, messageIds: ids }) => {
                        const removed = emails.filter(email => ids.includes(email.messageId));
                        updateBoxCount(folder, -removed.filter(email => !email.isSeen).length, -removed.length);
                    });
                }

                if (activeEmailMessageId && succeededIds.includes(activeEmailMessageId)) {
                    setActiveEmailMessageId(null);
                    setEmailDetailSelected(null);
                }

                if (remainingEmails.length === 0) {
                    const targetPage = mailListPage > 1 ? mailListPage - 1 : 1;
                    await fetchEmails(targetPage, boxName);
                }
            }
            return response;
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to delete emails');
            throw err;
        } finally {
            setLoading(false);
        }
    }

    return {
        markAsRead,
        markAsUnread,
        deleteEmail,
        loading,
        error
    }
}
