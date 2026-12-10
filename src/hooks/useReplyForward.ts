import type { Email } from '@models/Email';
import { useMailData } from '@context/MailDataContext';
import { formatDate, TimeFormat } from '@utils/dateUtil';
import { prepareQuotedEmailHtml } from '@utils/emailHtmlUtil';
import { useCallback, useState } from 'react';
import { useContacts } from '../context/index';
import { userStorage } from '@utils/userStorage';
import { getReplyToAddresses } from '@utils/replyToUtil';

export type ReplyForwardType = 'reply' | 'replyAll' | 'forward';

export interface ReplyForwardState {
    isOpen: boolean;
    type: ReplyForwardType | null;
    sourceEmail: Email | null;
    targetId: string | null; // For thread emails, stores the unique identifier
}

type EmailAddress = {
    email: string;
    name?: string;
};

export const useReplyForward = () => {
    const { fetchContacts } = useContacts();
    const { refreshUserPermissions } = useMailData();
    const [replyForwardState, setReplyForwardState] = useState<ReplyForwardState>({
        isOpen: false,
        type: null,
        sourceEmail: null,
        targetId: null
    });

    const openReplyForward = useCallback((
        type: ReplyForwardType,
        email: Email,
        targetId?: string
    ) => {
        fetchContacts();
        void refreshUserPermissions();
        setReplyForwardState({
            isOpen: true,
            type,
            sourceEmail: email,
            targetId: targetId || null
        });
        // Scroll into view is handled by ReplyForwardComposer on mount so it
        // waits for the lazy-loaded composer (long threads / tall mail bodies).
    }, [fetchContacts, refreshUserPermissions]);

    const closeReplyForward = useCallback(() => {
        setReplyForwardState({
            isOpen: false,
            type: null,
            sourceEmail: null,
            targetId: null
        });
    }, []);

    const getRecipients = useCallback((type: ReplyForwardType, email: Email) => {
        const currentUserEmail = (userStorage.getItem('email') || '').toLowerCase();

        const extractEmails = (list: EmailAddress[] = []) => list.filter(v => v?.email);

        const unique = (list: EmailAddress[] = []) =>
            Array.from(new Map(list.map(v => [v.email.toLowerCase(), v])).values());

        const withoutCurrentUser = (list: EmailAddress[] = []) => {
            if (!currentUserEmail) return list;
            return list.filter(v => v.email.toLowerCase() !== currentUserEmail);
        };

        const from = extractEmails(email.from || []);
        const to = extractEmails(email.to || []);
        const cc = extractEmails(email.cc || []);
        const bcc = extractEmails(email.bcc || []);
        const replyTo = getReplyToAddresses(email);
        // Reply-To (when present) replaces From as the reply target.
        const replyTarget = replyTo.length > 0 ? replyTo : from;

        const fromHasCurrentUser = currentUserEmail ? from.some(v => v.email.toLowerCase() === currentUserEmail) : false;

        switch (type) {
            case 'reply':
                if (fromHasCurrentUser) {
                    return {
                        to: withoutCurrentUser(unique(to)),
                        cc: [],
                        bcc: []
                    };
                }

                return {
                    to: withoutCurrentUser(unique(replyTarget)),
                    cc: [],
                    bcc: []
                };

            case 'replyAll':
                return {
                    to: withoutCurrentUser(unique([...replyTarget, ...to])),
                    cc: withoutCurrentUser(unique(cc)),
                    bcc: withoutCurrentUser(unique(bcc))
                };

            case 'forward':
                return {
                    to: [],
                    cc: [],
                    bcc: []
                };

            default:
                return {
                    to: [],
                    cc: [],
                    bcc: []
                };
        }
    }, []);

    const getSubject = useCallback((type: ReplyForwardType, email: Email) => {
        const prefix = type === 'forward' ? 'Fwd: ' : 'Re: ';
        return email.subject.startsWith(prefix) ? email.subject : `${prefix}${email.subject}`;
    }, []);

    const getBody = useCallback((type: ReplyForwardType, email: Email) => {
        const isForward = type === 'forward';

        const from = email.from.map(v => v.email).join(', ');
        const to = email.to.map(v => v.email).join(', ');
        const cc = email.cc?.map(v => v.email).join(', ');

        const containerStyle =
            'width:100%;max-width:100%;overflow-x:auto;box-sizing:border-box;margin-top:10px;';

        const header = `
                    <br>
                    <div
                        id="${isForward ? 'forwarded-message' : 'quoted-message'}"
                        class="${isForward ? 'forwarded-message' : 'quoted-message'}"
                        style="border-left:2px solid #ccc;padding-left:10px;margin-top:8px;color:#666;font-size:0.9em;"
                    >
                        <div style="font-weight:bold;margin-bottom:10px;">
                            -------- ${isForward ? 'Forwarded' : 'Original'} Message --------
                        </div>
                        <div><strong>From:</strong> ${from}</div>
                        <div><strong>Date:</strong> ${formatDate(email.date, TimeFormat.FORWARD_TIME)}</div>
                        <div><strong>Subject:</strong> ${email.subject}</div>
                        <div><strong>To:</strong> ${to}</div>
                        ${cc ? `<div><strong>CC:</strong> ${cc}</div>` : ''}
                    </div>
                `;

        let content = '[No content]';
        let extraStyle = 'color:#999;';

        const escapeText = (text: string) =>
            text
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');

        if (email.body) {
            // Keep layout CSS by inlining it. Stripping <style> (old behavior)
            // made centered marketing templates shift left in the reply and
            // for recipients after send. Heavy newsletters are capped inside
            // prepareQuotedEmailHtml so Reply cannot freeze the tab.
            const prepared = prepareQuotedEmailHtml(email.body);
            // CKEditor still locks up on enormous quoted DOM trees — fall back
            // to plain text when the HTML quote is too large.
            if (prepared.length > 180_000 && email.bodyText?.trim()) {
                content = escapeText(email.bodyText);
                extraStyle = 'white-space:pre-wrap;font-family:monospace;';
            } else {
                content = prepared;
                extraStyle = '';
            }
        } else if (email.bodyText) {
            content = escapeText(email.bodyText);
            extraStyle = 'white-space:pre-wrap;font-family:monospace;';
        }

        return `${header}
                    <div class="quoted-content" style="${containerStyle}${extraStyle}">
                        ${content}
                    </div>
                `;
    }, []);

    return {
        replyForwardState,
        openReplyForward,
        closeReplyForward,
        getRecipients,
        getSubject,
        getBody
    };
};
