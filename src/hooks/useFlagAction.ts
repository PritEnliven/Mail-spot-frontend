import { useCallback, useLayoutEffect, useRef } from 'react';
import { showError } from '@components/ui/toast/toastNotification';
import { useMailData } from '@context/MailDataContext';
import type { Email } from '@models/Email';
import {
    markEmailsImportant,
    starEmails,
    type FlagToggleResult,
} from '@services/emailAction/emailActionService';
import { getFlagBoxRole, getEmailFlag, type FlagRole } from '@utils/flagUtil';

type FlagApiResponse = FlagToggleResult & {
    statusCode?: number;
    data?: FlagToggleResult;
    silent?: boolean;
    isLinkedAccountSignedOut?: boolean;
};

const FAILURE_MESSAGE: Record<FlagRole, string> = {
    starred: 'Could not update star',
    important: 'Could not update importance',
};

/**
 * Star / Important toggles: flip the rows at once, then reconcile with the server.
 * Ids the server refuses revert to their previous state. In the matching
 * Starred / Important view, rows the user un-flagged leave the list once confirmed.
 */
export function useFlagAction() {
    const {
        emails,
        boxName,
        emailDetailSelected,
        headerSearchResults,
        applyEmailFlag,
        applyFlagBoxCounts,
        deleteEmailState,
    } = useMailData();

    // Read through refs so callers can hold a stable function across renders.
    const stateRef = useRef({ emails, boxName, emailDetailSelected, headerSearchResults });
    useLayoutEffect(() => {
        stateRef.current = { emails, boxName, emailDetailSelected, headerSearchResults };
    }, [emails, boxName, emailDetailSelected, headerSearchResults]);

    const setFlag = useCallback(async (role: FlagRole, messageIds: string[], value: boolean) => {
        const ids = Array.from(new Set(messageIds.filter(Boolean)));
        if (ids.length === 0) return false;

        const { emails: rows, emailDetailSelected: openEmail, headerSearchResults: searchRows } = stateRef.current;
        const known = new Map<string, Email>();
        [...rows, ...searchRows, ...(openEmail ? [openEmail] : [])].forEach((email) => {
            if (email?.messageId && !known.has(email.messageId)) known.set(email.messageId, email);
        });

        const previous: Record<string, boolean> = {};
        const optimistic: Record<string, boolean> = {};
        ids.forEach((id) => {
            previous[id] = getEmailFlag(known.get(id), role);
            optimistic[id] = value;
        });
        applyEmailFlag(role, optimistic);

        const revert = (revertIds: string[]) => {
            if (revertIds.length === 0) return;
            const values: Record<string, boolean> = {};
            revertIds.forEach((id) => { values[id] = previous[id] ?? !value; });
            applyEmailFlag(role, values);
        };

        let response: FlagApiResponse | undefined;
        try {
            response = role === 'starred'
                ? await starEmails({ messageIds: ids, starred: value })
                : await markEmailsImportant({ messageIds: ids, important: value });
        } catch (error) {
            response = error as FlagApiResponse;
        }

        const ok = response?.statusCode === 200 || response?.statusCode === 207;
        // Error responses spread the body at the top level (see apiService interceptor).
        const result: FlagToggleResult = (ok ? response?.data : response?.data ?? response) ?? {};

        if (!ok) {
            revert(ids);
            applyFlagBoxCounts(result?.counts);
            if (!response?.silent && !response?.isLinkedAccountSignedOut) {
                showError(FAILURE_MESSAGE[role]);
            }
            return false;
        }

        const failed = new Set((result.failedMessageIds ?? []).filter((id) => ids.includes(id)));
        revert(Array.from(failed));
        applyFlagBoxCounts(result.counts);

        const confirmed = Array.isArray(result.updatedMessageIds)
            ? result.updatedMessageIds.filter((id) => ids.includes(id) && !failed.has(id))
            : ids.filter((id) => !failed.has(id));

        // Un-flagging inside the matching view removes the row. Check the box open now,
        // not at click time, so a folder switch mid-request never drops rows elsewhere.
        if (!value && getFlagBoxRole(stateRef.current.boxName) === role && confirmed.length > 0) {
            deleteEmailState(confirmed, true);
        }

        if (failed.size > 0) {
            showError(`${FAILURE_MESSAGE[role]} for ${failed.size} email${failed.size > 1 ? 's' : ''}`);
        }
        return failed.size === 0;
    }, [applyEmailFlag, applyFlagBoxCounts, deleteEmailState]);

    const setStarred = useCallback(
        (messageIds: string[], starred: boolean) => setFlag('starred', messageIds, starred),
        [setFlag],
    );

    const setImportant = useCallback(
        (messageIds: string[], important: boolean) => setFlag('important', messageIds, important),
        [setFlag],
    );

    return { setStarred, setImportant };
}
