
interface CalendarEvent {
    id: string;
    title: string;
    start: string;
    end: string;
    [key: string]: any;
}

type CalendarSharePermission = 'view' | 'edit' | 'manage';
type CalendarShareStatus = 'pending' | 'accepted' | 'declined' | 'revoked';

/** Server-resolved permission for the current session (owner is never a share). */
type EffectivePermission = 'owner' | CalendarSharePermission;

/** Server-resolved actions for the current session. UI gates read only these. */
interface CalendarCapabilities {
    viewEvents: boolean;
    editEvents: boolean;
    editSettings: boolean;
    manageSharing: boolean;
    deleteCalendar: boolean;
}

type CalendarAccessReason = 'NON_TENANT_SESSION' | 'EXTERNAL_RECIPIENT';

type RecipientType = 'internal' | 'external';
type RecipientReason =
    | 'UNREGISTERED'
    | 'NOT_MEMBER'
    | 'OTHER_TENANT'
    | 'MEMBERSHIP_INACTIVE'
    | 'PERSONAL_CALENDAR';

interface UserCalendar {
    _id: string;
    name: string;
    color: string;
    isDefault: boolean;
    createdAt?: string;
    updatedAt?: string;
    isShared?: boolean;
    /** Legacy alias of effectivePermission (never 'owner' on older servers). */
    permission?: CalendarSharePermission | EffectivePermission;
    ownerEmail?: string;
    shareId?: string;
    isOwner?: boolean;
    accessRole?: RecipientType;
    effectivePermission?: EffectivePermission;
    /** Only sent to sessions that can manage sharing. */
    grantedPermission?: EffectivePermission;
    capabilities?: CalendarCapabilities;
    accessReason?: CalendarAccessReason | null;
    organizationName?: string;
    orgName?: string;
}

interface CalendarShare {
    _id: string;
    calendarId: string;
    inviteeEmail: string;
    permission: CalendarSharePermission;
    status: CalendarShareStatus;
    feedToken?: string;
    respondedAt?: string;
    recipientType?: RecipientType;
    allowedPermissions?: CalendarSharePermission[];
    recipientReason?: RecipientReason | null;
    isOwner?: boolean;
}

interface ShareRecipientCheck {
    email: string;
    recipientType: RecipientType;
    allowedPermissions: CalendarSharePermission[];
    reason: RecipientReason | null;
}

interface EventDetail {
    id?: string,
    title: string,
    startDate: string,
    endDate: string,
    allDay: boolean,
    startTime: string | null,
    endTime: string | null,
    eventDescription: string,
    recurrence?: any,
    location: string,
    meetingLink: string,
    guestList: any,
    timeZone: string,
    selectedEventDate?: string | Date,
    isEdit?: boolean,
    folderIconColor?: string,
    eventColor?: string,
    calendarId?: string,
    calendarName?: string,
    calendarColor?: string,
    canEdit?: boolean,
    effectivePermission?: EffectivePermission,
}

export type {
    CalendarAccessReason,
    CalendarCapabilities,
    CalendarEvent,
    CalendarShare,
    CalendarSharePermission,
    CalendarShareStatus,
    EffectivePermission,
    EventDetail,
    RecipientReason,
    RecipientType,
    ShareRecipientCheck,
    UserCalendar,
}
