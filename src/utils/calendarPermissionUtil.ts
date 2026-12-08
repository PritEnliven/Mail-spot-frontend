import type {
    CalendarSharePermission,
    EffectivePermission,
    UserCalendar,
} from '@models/CalendarModels';

/**
 * Calendar permission helpers.
 *
 * The server is the source of truth: each calendar from `/calendar/get` carries
 * `capabilities`, and every UI gate reads those. The legacy fallbacks below only
 * apply to responses from older servers that do not send `capabilities`.
 */

function isOwnedCalendar(calendar: UserCalendar): boolean {
    if (typeof calendar.isOwner === 'boolean') return calendar.isOwner;
    return !calendar.isShared;
}

/** Permission the current session actually has (falls back to legacy `permission`). */
function calendarPermissionOf(calendar: UserCalendar): EffectivePermission {
    if (calendar.effectivePermission) return calendar.effectivePermission;
    if (calendar.permission) return calendar.permission;
    return isOwnedCalendar(calendar) ? 'owner' : 'view';
}

function legacyCanWrite(calendar: UserCalendar): boolean {
    const permission = calendarPermissionOf(calendar);
    return permission === 'owner' || permission === 'manage' || permission === 'edit';
}

function canWriteEvents(calendar: UserCalendar): boolean {
    if (calendar.capabilities) return calendar.capabilities.editEvents;
    return legacyCanWrite(calendar);
}

function canEditSettings(calendar: UserCalendar): boolean {
    if (calendar.capabilities) return calendar.capabilities.editSettings;
    return isOwnedCalendar(calendar);
}

function canManageShares(calendar: UserCalendar): boolean {
    if (calendar.capabilities) return calendar.capabilities.manageSharing;
    const permission = calendarPermissionOf(calendar);
    return permission === 'owner' || permission === 'manage';
}

function canDeleteCalendar(calendar: UserCalendar): boolean {
    if (calendar.isDefault) return false;
    if (calendar.capabilities) return calendar.capabilities.deleteCalendar;
    return isOwnedCalendar(calendar);
}

function canLeaveShare(calendar: UserCalendar): boolean {
    return Boolean(calendar.isShared && calendar.shareId);
}

function writableCalendars(calendars: UserCalendar[]): UserCalendar[] {
    return calendars.filter(canWriteEvents);
}

function permissionLabel(permission?: CalendarSharePermission | EffectivePermission): string {
    if (permission === 'owner') return 'Owner';
    if (permission === 'edit') return 'Edit';
    if (permission === 'manage') return 'Manage';
    return 'View';
}

/** Short explanation when the server limited this session's access, or null. */
function limitedAccessHint(calendar: UserCalendar): string | null {
    if (calendar.accessReason === 'NON_TENANT_SESSION') {
        const org = calendar.organizationName || calendar.orgName;
        return org
            ? `View only in this workspace. Sign in to ${org} to edit.`
            : "View only in this workspace. Sign in to the calendar's organization to edit.";
    }
    if (calendar.accessReason === 'EXTERNAL_RECIPIENT') {
        return 'View only. Shared from outside your organization.';
    }
    return null;
}

const ALL_SHARE_PERMISSIONS: CalendarSharePermission[] = ['view', 'edit', 'manage'];

/**
 * Mark events on read-only calendars as non-editable so FullCalendar never lets
 * them be dragged or resized (even if drag/resize is enabled globally later).
 */
interface CalendarLinkedEvent {
    calendarId?: unknown;
    extendedProps?: { calendarId?: unknown };
}

function markReadOnlyEvents<T extends object>(events: T[], calendars: UserCalendar[]): T[] {
    if (events.length === 0 || calendars.length === 0) return events;
    const readOnlyIds = new Set(
        calendars.filter((calendar) => !canWriteEvents(calendar)).map((calendar) => calendar._id)
    );
    if (readOnlyIds.size === 0) return events;
    return events.map((event) => {
        const linked = event as CalendarLinkedEvent;
        const calendarId = linked.calendarId ?? linked.extendedProps?.calendarId;
        if (calendarId && readOnlyIds.has(String(calendarId))) {
            return { ...event, editable: false, startEditable: false, durationEditable: false };
        }
        return event;
    });
}

export {
    ALL_SHARE_PERMISSIONS,
    calendarPermissionOf,
    canDeleteCalendar,
    canEditSettings,
    canLeaveShare,
    canManageShares,
    canWriteEvents,
    isOwnedCalendar,
    limitedAccessHint,
    markReadOnlyEvents,
    permissionLabel,
    writableCalendars,
};
