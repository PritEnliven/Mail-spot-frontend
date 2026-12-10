export type CalendarInviteMethod = 'REQUEST' | 'REPLY' | 'CANCEL' | string;
export type CalendarPartstat = 'NEEDS-ACTION' | 'ACCEPTED' | 'TENTATIVE' | 'DECLINED';

export interface CalendarInvitePerson {
    name?: string;
    email?: string;
    partstat?: string;
}

export interface CalendarInvite {
    method?: CalendarInviteMethod;
    uid?: string;
    eventId?: string;
    title?: string;
    summary?: string;
    start?: string;
    startDate?: string;
    end?: string;
    endDate?: string;
    allDay?: boolean;
    fullDay?: boolean;
    location?: string;
    organizer?: CalendarInvitePerson | string;
    attendees?: CalendarInvitePerson[];
    myPartstat?: string;
    partstat?: string;
    attendeePartstat?: string;
    responderName?: string;
}

export interface Email {
    id: string;
    _id?: string;
    uid: number;
    messageId: string;
    threadId: string;
    from: EmailAddress[];
    to: EmailAddress[];
    cc: EmailAddress[];
    bcc: EmailAddress[];
    /** Reply-To header addresses. Empty or missing (older synced mail) when the header is absent. */
    replyTo?: EmailAddress[];
    subject: string;
    /** IMAP flags. Starred = includes '\\Flagged' (list rows carry no isStarred). */
    flags: string[];
    isSeen: boolean;
    /** Always present on list rows (default false). */
    isImportant?: boolean;
    /** Only returned by get-single-email and flagBoxUpdated; list rows use flags. */
    isStarred?: boolean;
    body: string;
    bodyText: string;
    threadCount: number;
    remainingAttachments: number;
    attachments: any[];
    userId: string;
    service: string;
    boxName: string[];
    isBodyHtml: boolean;
    customBoxes: any[];
    date: string;
    relativeDate: any;
    isSchedule?: boolean;
    isSearchEmail?: boolean;
    calendarInvite?: CalendarInvite | null;
    /** True when the email lives only in a local (DB) folder — not on IMAP. */
    isLocalOnly?: boolean;
    localFolderId?: string | null;
    /** Present when list is arranged (flat message view). */
    groupKey?: string;
    groupLabel?: string;
    isGroupStart?: boolean;
    /** Bytes when arrangeBy is size (or otherwise provided). */
    size?: number;
    /** AI-applied label names from the backend labeling pipeline. */
    aiLabels?: Array<string | { name?: string }>;
}

export interface EmailAddress {
    name: string;
    email: string;
}