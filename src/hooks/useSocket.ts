import { useEffect, useRef } from 'react';
import { getSocket, disconnectSocket } from '@services/socket/socket';
import { useMailData } from '@context/MailDataContext';
import { useAccount, consumeLocalUnlink } from '@context/AccountContext';
import { useContacts } from '@context/ContactsContext';
import { useProfile } from '@context/userContext';
import { useMailUI } from '@context/MailUIContext';
import type { Email } from '@models/Email';
import type { Socket } from 'socket.io-client';
import { notificationManager } from '@utils/notifications';
import { useNavigate } from 'react-router-dom';
import { ApiInterceptor, getActiveAccountId, LINKED_ACCOUNT_SIGNED_OUT_EVENT, type LinkedAccountSignedOutEventDetail } from '@services/apiService';
import { clearAccountSession } from '@context/AccountContext';
import { showOutboundSendFailedToast, showWarning } from '@components/ui/toast/toastNotification';
import { DEFAULT_SORT_ORDER, type ArrangeBy, type SortOrder } from '@constants/arrangeBy';
import { mergeIntoArrangedList } from '@utils/arrangeEmailUtil';
import { dispatchOpenAccountReauth } from '@services/accounts/accountService';
import { resolvePendingOutboundSend } from '@services/socket/pendingOutboundSend';
import { getFlagBoxRole, isEmailStarred, type FlagBoxCounts, type FlagRole } from '@utils/flagUtil';

export type OutboundSendFailedPayload = {
    clientMessageId?: string;
    emailId?: string;
    status?: string;
    error?: string;
    permanent?: boolean;
    threadId?: string;
    boxName?: string;
    accountId?: string;
    accountEmail?: string;
    email?: string;
};

export type OutboundSendSentPayload = {
    clientMessageId?: string;
    emailId?: string;
    status?: string;
    threadId?: string;
    boxName?: string;
    accountId?: string;
};

/**
 * After a star / important toggle: role, value, the emails the server changed and counts.
 * Important changed in another mail client: role 'important', reason 'server-label-sync',
 * counts only (no emails / value).
 */
export type FlagBoxUpdatedPayload = {
    accountId?: string;
    role?: FlagRole;
    value?: boolean;
    reason?: string;
    emails?: Array<{
        messageId: string;
        threadId?: string;
        uid?: number;
        isStarred?: boolean;
        isImportant?: boolean;
        flags?: string[];
    }>;
    counts?: FlagBoxCounts;
};

type EventCallback = (...args: any[]) => void;

export const useSocketEvent = (event: string, callback: EventCallback): void => {
    // Store latest callback in a ref — handler identity stays stable across renders
    const callbackRef = useRef(callback);
    callbackRef.current = callback;

    useEffect(() => {
        let cancelled = false;
        let socket: Socket | null = null;

        // Stable wrapper — registered once, always calls the latest callback
        const handler: EventCallback = (...args) => callbackRef.current(...args);

        const setup = async () => {
            try {
                const s = await getSocket();
                if (cancelled) return;
                socket = s;
                s.on(event, handler);
            } catch (err) {
                console.error('Socket event error', err);
            }
        };

        setup();

        return () => {
            cancelled = true;
            socket?.off(event, handler);
        };
    }, [event]); // callback intentionally omitted — handled via ref
};

export const useMailSocket = () => {
    const navigate = useNavigate();
    const {
        emails,
        setEmails,
        boxName,
        pagination,
        updateEmailReadState,
        setPagination,
        updateBoxCount,
        addNewEmail,
        updateEmail,
        deleteEmail,
        updateEmailAttachment,
        activeEmailMessageId,
        arrangeBy,
        sortOrder,
        applyEmailFlag,
        applyFlagBoxCounts,
        deleteEmailState,
        fetchEmails,
        mailListPage,
    } = useMailData();
    // Flag handlers read the latest context functions through one ref.
    const flagDepsRef = useRef({ applyEmailFlag, applyFlagBoxCounts, deleteEmailState, fetchEmails, updateBoxCount, mailListPage });
    flagDepsRef.current = { applyEmailFlag, applyFlagBoxCounts, deleteEmailState, fetchEmails, updateBoxCount, mailListPage };
    const emailsRef = useRef(emails);
    const boxNameRef = useRef(boxName);
    const setEmailsRef = useRef(setEmails);
    const addEmailRef = useRef(addNewEmail);
    const updateRef = useRef(updateEmail);
    const deleteRef = useRef(deleteEmail);
    const arrangeByRef = useRef<ArrangeBy | null>(arrangeBy);
    const sortOrderRef = useRef<SortOrder | null>(sortOrder);

    const paginationRef = useRef(pagination);
    const activeEmailMessageIdRef = useRef(activeEmailMessageId);
    const updateEmailAttachmentRef = useRef(updateEmailAttachment);

    activeEmailMessageIdRef.current = activeEmailMessageId;
    updateEmailAttachmentRef.current = updateEmailAttachment;
    arrangeByRef.current = arrangeBy;
    sortOrderRef.current = sortOrder;

    useEffect(() => {
        paginationRef.current = pagination;
    }, [pagination]);

    // Sync refs every render — no effect needed, no re-subscription triggered
    emailsRef.current = emails;
    boxNameRef.current = boxName;
    setEmailsRef.current = setEmails;
    addEmailRef.current = addNewEmail;
    updateRef.current = updateEmail;
    deleteRef.current = deleteEmail;

    const updateEmailReadStateRef = useRef(updateEmailReadState);
    updateEmailReadStateRef.current = updateEmailReadState;

    useEffect(() => {
        let cancelled = false;
        let socket: Socket | null = null;
        // Shared ingest for inbound mail — used by both 'newEmail' and 'threadReply'.
        // Upsert by messageId (root-shaped payload) or threadId (reply-shaped), then move
        // the row to top. Only prepend when the thread isn't already on the list.
        // When Arrange by is active: insert under the correct group label instead of forcing top.
        const ingestInboundEmails = (rawEmails: Email[]) => {
            const boxLower = boxNameRef.current.toLowerCase().trim();
            const isInbox = boxLower === 'inbox' || boxLower.endsWith('/inbox') || boxLower.endsWith('.inbox');
            const isAllMail = boxLower.includes('all mail') || boxLower.includes('allmail');
            if (!isInbox && !isAllMail) return;

            const seenInBatch = new Set<string>();
            const incoming = (rawEmails ?? [])
                .map(e => ({ ...e, from: Array.isArray(e.from) ? e.from : [e.from] }))
                .filter(e => {
                    if (!e?.messageId || seenInBatch.has(e.messageId)) return false;
                    seenInBatch.add(e.messageId);
                    return true;
                });

            if (!incoming.length) return;

            const currentArrange = arrangeByRef.current;
            if (currentArrange) {
                const order = sortOrderRef.current ?? DEFAULT_SORT_ORDER[currentArrange];
                const prev = emailsRef.current;
                const existingIds = new Set(prev.map((e) => e.messageId));
                let addedRows = 0;
                let unreadDelta = 0;
                const notifications: Email[] = [];

                for (const email of incoming) {
                    const exists = existingIds.has(email.messageId);
                    if (!exists) {
                        addedRows += 1;
                        if (!email.isSeen) unreadDelta += 1;
                    } else {
                        const existing = prev.find((e) => e.messageId === email.messageId);
                        if (existing?.isSeen && !email.isSeen) unreadDelta += 1;
                    }
                    notifications.push(email);
                }

                const next = mergeIntoArrangedList(prev, incoming, currentArrange, order);

                if (addedRows > 0) {
                    const currentPagination = paginationRef.current;
                    if (currentPagination) {
                        setPagination({
                            ...currentPagination,
                            totalEmails: currentPagination.totalEmails + addedRows,
                            endCount: currentPagination.endCount + addedRows,
                        });
                    }
                }
                if (unreadDelta !== 0 || addedRows > 0) {
                    updateBoxCount(boxNameRef.current, unreadDelta, addedRows);
                }

                emailsRef.current = next;
                setEmailsRef.current(next);
                notifications.forEach((e) => notificationManager.showNewEmailNotification(e));
                return;
            }

            let next = [...emailsRef.current];
            let addedRows = 0;
            let unreadDelta = 0;
            const notifications: Email[] = [];

            for (const email of incoming) {
                const byMessageId = next.findIndex(e => e.messageId === email.messageId);
                const byThreadId =
                    byMessageId === -1 && email.threadId
                        ? next.findIndex(e => e.threadId === email.threadId)
                        : -1;
                const idx = byMessageId !== -1 ? byMessageId : byThreadId;

                if (idx !== -1) {
                    const existing = next[idx];
                    const existingCount = existing.threadCount ?? 1;
                    // Prefer authoritative backend count; for reply-shaped payloads
                    // (new messageId into an existing thread) bump when count is missing.
                    let nextCount = existingCount;
                    if (typeof email.threadCount === 'number' && email.threadCount > existingCount) {
                        nextCount = email.threadCount;
                    } else if (byMessageId === -1) {
                        nextCount = existingCount + 1;
                    }

                    if (existing.isSeen) unreadDelta += 1;

                    // Keep list-row identity (messageId/uid) so opening still loads the
                    // thread root. Keep root subject; refresh sender/date/count from newest.
                    const updated: Email = {
                        ...existing,
                        from: email.from ?? existing.from,
                        subject: byMessageId !== -1
                            ? (email.subject || existing.subject)
                            : existing.subject,
                        date: email.date || existing.date,
                        relativeDate: email.relativeDate ?? existing.relativeDate,
                        attachments: email.attachments ?? existing.attachments,
                        remainingAttachments:
                            email.remainingAttachments ?? existing.remainingAttachments,
                        flags: email.flags?.filter(f => f !== '\\Seen') ?? existing.flags ?? [],
                        isSeen: false,
                        threadCount: nextCount,
                        threadId: email.threadId || existing.threadId,
                    };
                    next.splice(idx, 1);
                    next = [updated, ...next];
                    notifications.push({
                        ...updated,
                        messageId: email.messageId || updated.messageId,
                        from: email.from,
                        subject: email.subject || updated.subject,
                    });
                    continue;
                }

                addedRows += 1;
                if (!email.isSeen) unreadDelta += 1;
                next = [email, ...next];
                notifications.push(email);
            }

            if (addedRows > 0) {
                const currentPagination = paginationRef.current;
                if (currentPagination) {
                    setPagination({
                        ...currentPagination,
                        totalEmails: currentPagination.totalEmails + addedRows,
                        endCount: currentPagination.endCount + addedRows
                    });
                }
            }
            if (unreadDelta !== 0 || addedRows > 0) {
                updateBoxCount(boxNameRef.current, unreadDelta, addedRows);
            }

            emailsRef.current = next;
            setEmailsRef.current(next);
            notifications.forEach(e => notificationManager.showNewEmailNotification(e));
        };

        const handleNewEmail = (payload: { accountId?: string; emails: Email[]; unreadCount: number; totalCount: number; boxName: string }) => {
            console.log('handleNewEmail', payload);
            if (payload.accountId && payload.accountId !== getActiveAccountId()) return;
            const incoming = payload?.emails ?? [];
            const payloadBox = payload?.boxName;
            if (!incoming.length) return;

            const payloadBoxLower = (payloadBox || '').toLowerCase().trim();
            const isInboxPayload =
                payloadBoxLower === 'inbox' ||
                payloadBoxLower.endsWith('/inbox') ||
                payloadBoxLower.endsWith('.inbox');
            const isAllMailPayload =
                payloadBoxLower.includes('all mail') || payloadBoxLower.includes('allmail');
                
            const isSentPayload = payloadBoxLower.includes('sent');

            // Inbox / All Mail — existing thread-aware ingest
            if (!payloadBox || isInboxPayload || isAllMailPayload) {
                ingestInboundEmails(incoming);
                return;
            }

            // Sent (and other non-inbox boxes): always bump sidebar count for that box
            const addedUnread = incoming.filter(
                (e) => !e.isSeen && !(Array.isArray(e.flags) && e.flags.includes('\\Seen'))
            ).length;

            updateBoxCount(payloadBox, addedUnread, incoming.length);

            const currentBoxLower = boxNameRef.current.toLowerCase().trim();

            const viewingThisBox =
                currentBoxLower === payloadBoxLower ||
                (isSentPayload && currentBoxLower.includes('sent'));

            if (!viewingThisBox) return;

            const normalized = incoming
                .map((e) => ({
                    ...e,
                    from: Array.isArray(e.from) ? e.from : [e.from],
                    to: Array.isArray(e.to) ? e.to : e.to ? [e.to] : [],
                    isSeen: true,
                    flags: Array.isArray(e.flags) && e.flags.length ? e.flags : ['\\Seen'],
                }))
                .filter(
                    (e) =>
                        e?.messageId &&
                        !emailsRef.current.some((ex) => ex.messageId === e.messageId)
                );

            if (!normalized.length) return;

            const currentPagination = paginationRef.current;
            if (currentPagination) {
                setPagination({
                    ...currentPagination,
                    totalEmails: currentPagination.totalEmails + normalized.length,
                    endCount: currentPagination.endCount + normalized.length,
                });
            }

            setEmailsRef.current((prev: Email[]) => {
                const currentArrange = arrangeByRef.current;
                if (currentArrange) {
                    return mergeIntoArrangedList(
                        prev,
                        normalized,
                        currentArrange,
                        sortOrderRef.current ?? DEFAULT_SORT_ORDER[currentArrange],
                    );
                }
                let next = [...prev];
                for (const email of normalized) {
                    if (next.some((e) => e.messageId === email.messageId)) continue;
                    next = [email, ...next];
                }
                return next;
            });
        };

        const handleEmailUpdated = (data: Partial<Email> & { messageId: string; accountId?: string }) => {
            console.log('handleEmailUpdated', data);
            if (data.accountId && data.accountId !== getActiveAccountId()) return;
            if (!data.messageId) return;

            const existing = emailsRef.current.find((e) => e.messageId === data.messageId);

            if (typeof data.isSeen === 'boolean') {
                updateEmailReadStateRef.current([data.messageId], data.isSeen);
                // Flags arrive with isSeen when changed in another client (e.g. a star):
                // still apply them, the server's list is authoritative.
                if (!Array.isArray(data.flags)) return;
            }

            const { isSeen: _isSeen, ...rest } = data;
            updateRef.current((typeof data.isSeen === 'boolean' ? rest : data) as Email);

            // Recompute the star from flags.
            if (!existing || !Array.isArray(data.flags)) return;
            const wasStarred = isEmailStarred(existing);
            const nowStarred = isEmailStarred({ flags: data.flags });
            if (wasStarred === nowStarred) return;

            const { updateBoxCount: bumpCount, deleteEmailState: removeRows } = flagDepsRef.current;
            const isUnread = typeof data.isSeen === 'boolean' ? !data.isSeen : !existing.isSeen;
            bumpCount('starred', isUnread ? (nowStarred ? 1 : -1) : 0, nowStarred ? 1 : -1);
            if (!nowStarred && getFlagBoxRole(boxNameRef.current) === 'starred') {
                removeRows([data.messageId], true);
            }
        };

        const handleFlagBoxUpdated = (payload: FlagBoxUpdatedPayload) => {
            console.log('handleFlagBoxUpdated', payload);
            if (!payload) return;
            if (payload.accountId && payload.accountId !== getActiveAccountId()) return;

            const { applyEmailFlag: applyFlag, applyFlagBoxCounts: applyCounts, deleteEmailState: removeRows, fetchEmails: reload } = flagDepsRef.current;
            applyCounts(payload.counts);

            const role = payload.role === 'important' ? 'important' : payload.role === 'starred' ? 'starred' : null;
            if (!role) return;
            const viewRole = getFlagBoxRole(boxNameRef.current);

            // Important changed in another mail client: no email list, reload the open view.
            if (!Array.isArray(payload.emails)) {
                if (payload.reason === 'server-label-sync' && viewRole === role) {
                    void reload(1, boxNameRef.current);
                }
                return;
            }

            const values: Record<string, boolean> = {};
            payload.emails.forEach((e) => {
                if (!e?.messageId) return;
                const value = role === 'starred'
                    ? (typeof e.isStarred === 'boolean' ? e.isStarred : isEmailStarred(e))
                    : (typeof e.isImportant === 'boolean' ? e.isImportant : payload.value);
                if (typeof value === 'boolean') values[e.messageId] = value;
            });
            if (Object.keys(values).length === 0) return;
            applyFlag(role, values);

            // Other flag fields the server sent along (e.g. the full flags list).
            payload.emails.forEach((e) => {
                if (e?.messageId && Array.isArray(e.flags)) {
                    updateRef.current({ messageId: e.messageId, flags: e.flags } as Email);
                }
            });

            if (viewRole === role) {
                const cleared = Object.keys(values).filter((id) => values[id] === false);
                if (cleared.length) removeRows(cleared, true);
            }
        };

        const handleEmailDeleted = (data: (Email | Email[]) | { accountId?: string; emails?: Email[] }) => {
            console.log('handleEmailDeleted', data);
            // New payload shape: { accountId, emails: [...] }
            if (data && !Array.isArray(data) && 'emails' in data && Array.isArray((data as any).emails)) {
                const typed = data as { accountId?: string; emails: Email[] };
                if (typed.accountId && typed.accountId !== getActiveAccountId()) return;
                typed.emails.forEach(e => deleteRef.current(e.messageId));
                return;
            }
            // Legacy shapes
            if (Array.isArray(data)) {
                data.forEach(e => deleteRef.current(e.messageId));
            } else {
                deleteRef.current((data as Email).messageId);
            }
        };

        const handleThreadReply = (data: Email | Email[] | { emails?: Email[] }) => {
            console.log('Thread has received:', data);
            // Normalise the various payload shapes a backend might use for a reply,
            // then reuse the same list-ingestion path as 'newEmail'. The messageId
            // dedupe + idempotency guard keep the count correct if both events fire.
            const emails: Email[] = Array.isArray(data)? data : ((data as { emails?: Email[] })?.emails ?? (data ? [data as Email] : []));
            ingestInboundEmails(emails);
        };

        const handleAttachmentDownload = (data: any) => {
            console.log('Attachment downloaded', data);
            if (activeEmailMessageIdRef.current === data.messageId) {
                updateEmailAttachmentRef.current(data.messageId, data.attachment);
            }
        };

        // Clear only user session keys — never localStorage.clear(), which would
        // wipe adminToken shared across admin + user tabs in the same browser.
        const handleLogout = () => {
            disconnectSocket();
            ApiInterceptor.clearUserData();
            clearAccountSession();
            navigate('/login');
        };

        const init = async () => {
            try {
                const s = await getSocket();
                // Guard: effect may have been cleaned up while awaiting the socket
                if (cancelled) return;

                socket = s;
                s.on('newEmail', handleNewEmail);
                s.on('emailUpdated', handleEmailUpdated);
                s.on('flagBoxUpdated', handleFlagBoxUpdated);
                s.on('emailDeleted', handleEmailDeleted);
                s.on('threadReply', handleThreadReply);
                s.on('attachment:downloaded', handleAttachmentDownload);
                s.on('logout', handleLogout);
            } catch (err) {
                console.error('Mail socket init error', err);
            }
        };

        init();

        return () => {
            cancelled = true;
            if (socket) {
                // Pass exact handler references so only THIS hook's listeners are removed
                socket.off('newEmail', handleNewEmail);
                socket.off('emailUpdated', handleEmailUpdated);
                socket.off('flagBoxUpdated', handleFlagBoxUpdated);
                socket.off('emailDeleted', handleEmailDeleted);
                socket.off('threadReply', handleThreadReply);
                socket.off('attachment:downloaded', handleAttachmentDownload);
                socket.off('logout', handleLogout);
            }
        };
    }, []); // empty array — runs once on mount, cleans up on unmount
};

type LinkedAccountRevokedPayload = {
    accountId: string;
    email?: string;
    switchedToPrimary?: boolean;
};

type LinkedAccountSignedOutPayload = {
    accountId: string;
    email?: string;
    switchedToPrimary?: boolean;
    isSignedOut?: boolean;
};

const profileInitials = (email: string, username?: string): string => {
    const name = username || email.split('@')[0];
    const parts = name.split(/[\s._-]/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
};

/** Drop a revoked linked account from the switcher; reload primary mailbox when backend switched us. */
export const useLinkedAccountRevoked = () => {
    const {
        primaryAccount,
        prepareMailboxForAccount,
        removeRevokedAccount,
        fetchLinkedAccounts,
        activeAccountId,
    } = useAccount();
    const { reloadForAccountSwitch } = useMailData();
    const { fetchContacts } = useContacts();
    const { updateProfile, setProfileInitial } = useProfile();
    const { activeModals, closeModal } = useMailUI();
    const navigate = useNavigate();

    useSocketEvent('linked_account_revoked', async (payload: LinkedAccountRevokedPayload) => {
        const { accountId, email, switchedToPrimary } = payload ?? {};
        if (!accountId) return;

        // Initiating tab already showed "Account unlinked successfully" — only warn other sessions.
        const isLocalUnlink = consumeLocalUnlink(accountId);

        removeRevokedAccount(accountId, !!switchedToPrimary);
        void fetchLinkedAccounts();

        if (!isLocalUnlink) {
            showWarning(
                `${email || 'Linked account'} is no longer linked. Re-link the account to use it again.`
            );
        }

        const shouldReloadPrimary = switchedToPrimary || accountId === activeAccountId;
        // Local unlink of the active mailbox already reloads in AccountSwitcher.
        if (isLocalUnlink || !shouldReloadPrimary || !primaryAccount) return;

        try {
            prepareMailboxForAccount(primaryAccount.id);
            activeModals
                .filter((m) => m.type === 'compose')
                .forEach((m) => closeModal(m.id));

            navigate('/mail/INBOX', { replace: true });
            await reloadForAccountSwitch();
            await fetchContacts();

            const name = primaryAccount.username || primaryAccount.email.split('@')[0];
            updateProfile(name, primaryAccount.email);
            setProfileInitial(profileInitials(primaryAccount.email, primaryAccount.username));
        } 
        catch (err) {
            console.error('Failed to reload mailbox after linked account revoked', err);
            prepareMailboxForAccount(activeAccountId);
        }
    });
};

/** Keep signed-out linked accounts in the list; snap UI to primary when that mailbox was active. */
export const useLinkedAccountSignedOut = () => {
    const {
        primaryAccount,
        linkedAccounts,
        prepareMailboxForAccount,
        markAccountSignedOut,
        commitActiveAccount,
        activeAccountId,
    } = useAccount();
    const { reloadForAccountSwitch } = useMailData();
    const { fetchContacts } = useContacts();
    const { updateProfile, setProfileInitial } = useProfile();
    const { activeModals, closeModal } = useMailUI();
    const navigate = useNavigate();
    const recoverRef = useRef<(payload: LinkedAccountSignedOutPayload) => Promise<void>>(
        async () => undefined
    );
    const lastToastAtRef = useRef<{ accountId: string; at: number } | null>(null);

    recoverRef.current = async (payload: LinkedAccountSignedOutPayload) => {
        const { accountId, switchedToPrimary } = payload ?? {};
        if (!accountId) return;

        const existing = linkedAccounts.find((a) => a.id === accountId);
        const email = payload.email || existing?.email;
        const needsMailboxReload = markAccountSignedOut(accountId, !!switchedToPrimary);

        const now = Date.now();

        const lastToast = lastToastAtRef.current;
        if (!lastToast || lastToast.accountId !== accountId || now - lastToast.at > 2000) {
            lastToastAtRef.current = { accountId, at: now };
            showWarning(
                `${email || 'Linked account'} was signed out. Sign in again with the new password to use it.`
            );
        }

        if (!needsMailboxReload || !primaryAccount) return;

        try {
            prepareMailboxForAccount(primaryAccount.id);
            activeModals
                .filter((m) => m.type === 'compose')
                .forEach((m) => closeModal(m.id));

            navigate('/mail/INBOX', { replace: true });
            await reloadForAccountSwitch();
            await fetchContacts();
            commitActiveAccount(primaryAccount.id, primaryAccount.email);

            const name = primaryAccount.username || primaryAccount.email.split('@')[0];
            updateProfile(name, primaryAccount.email);
            setProfileInitial(profileInitials(primaryAccount.email, primaryAccount.username));
        } 
        catch (err) {
            console.error('Failed to reload mailbox after linked account signed out', err);
            prepareMailboxForAccount(primaryAccount.id);
        }
    };

    useSocketEvent('linked_account_signed_out', (payload: LinkedAccountSignedOutPayload) => {
        void recoverRef.current(payload);
    });

    useEffect(() => {
        const handler = (event: Event) => {
            const detail = (event as CustomEvent<LinkedAccountSignedOutEventDetail>).detail || {};
            if (!detail.accountId) {
                if (primaryAccount) {
                    prepareMailboxForAccount(primaryAccount.id);
                    if (activeAccountId && activeAccountId !== primaryAccount.id) {
                        commitActiveAccount(primaryAccount.id, primaryAccount.email);
                    }
                }
                return;
            }
            void recoverRef.current({
                accountId: detail.accountId,
                email: detail.email,
                switchedToPrimary: detail.switchedToPrimary !== false,
                isSignedOut: true,
            });
        };

        window.addEventListener(LINKED_ACCOUNT_SIGNED_OUT_EVENT, handler);
        return () => window.removeEventListener(LINKED_ACCOUNT_SIGNED_OUT_EVENT, handler);
    }, [activeAccountId, commitActiveAccount, prepareMailboxForAccount, primaryAccount]);
};

type AiFeaturesUpdatedPayload = {
    aiFeatures?: boolean;
    aiFeaturesEnabled?: boolean;
};

/** Live-toggle AI chat, smart replies, labels, summary when admin settings change. */
export const useAiFeaturesSocket = () => {
    const { userPermissions, setUserPermissions, refreshUserPermissions } = useMailData();
    const { setIsAiChatOpen } = useMailUI();
    const permissionsRef = useRef(userPermissions);
    permissionsRef.current = userPermissions;

    useSocketEvent('aiFeaturesUpdated', (payload: AiFeaturesUpdatedPayload) => {
        const rawFlag = payload?.aiFeatures ?? payload?.aiFeaturesEnabled;
        const enabled = rawFlag === true || (rawFlag as unknown) === 'true' || (rawFlag as unknown) === 1;
        const current = permissionsRef.current;

        if (current) {
            if (current.aiFeatures !== enabled) {
                setUserPermissions({ ...current, aiFeatures: enabled });
            }
        } else {
            void refreshUserPermissions();
        }

        if (!enabled) {
            setIsAiChatOpen(false);
        }
    });
};

/**
 * Compose / new-mail SMTP outcome (async after HTTP 200 pending).
 * Replies keep using outboundReplyFailed / outboundReplySent in EmailDetail.
 */
export const useOutboundSendSocket = () => {
    const { linkedAccounts, primaryAccount } = useAccount();

    const resolveAccountEmail = (payload: OutboundSendFailedPayload, pendingEmail?: string) => {
        if (payload.accountEmail || payload.email || pendingEmail) {
            return payload.accountEmail || payload.email || pendingEmail;
        }
        const accountId = payload.accountId;
        if (!accountId) return undefined;
        if (primaryAccount?.id === accountId) return primaryAccount.email;
        return linkedAccounts.find((a) => a.id === accountId)?.email;
    };

    useSocketEvent('outboundSendSent', (payload: OutboundSendSentPayload) => {
        resolvePendingOutboundSend(payload?.clientMessageId);
    });

    useSocketEvent('outboundSendFailed', (payload: OutboundSendFailedPayload) => {
        const pending = resolvePendingOutboundSend(payload?.clientMessageId);
        const error = payload?.error?.trim() || 'Failed to send email. Please try again.';
        const permanent = payload?.permanent === true;
        const email = resolveAccountEmail(payload ?? {}, pending?.accountEmail);

        showOutboundSendFailedToast({
            error,
            permanent,
            onReconnect: permanent
                ? () =>
                      dispatchOpenAccountReauth({
                          accountId: payload?.accountId || pending?.accountId,
                          email,
                      })
                : undefined,
        });
    });
};
