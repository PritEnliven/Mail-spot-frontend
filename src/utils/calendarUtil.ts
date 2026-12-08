import type { Guest } from '@components/ui/calendar/GuestTag';
import type { EventDetail } from "@models/CalendarModels";
import moment from 'moment';
import { formatDate, formatTime12HrFrom24HrString, TimeFormat } from "./dateUtil";
import { parseEmailAddress } from './emailUtil';

interface RecurrenceCustomData {
    type: string;
    interval: number;
    isCustom: boolean;
    intervalUnit: string;
    repeatOn: any[];
    endCondition: {
        type: 'never' | 'on' | 'after';
        untilDate?: string;
        count?: number;
    };
}

function focusEvent(info: any) {
    const previouslySelected = document.querySelector('.selected-day');
    if (previouslySelected) {
        previouslySelected.classList.remove('selected-day');
    }

    const currentFocused = document.querySelectorAll('.fc-event-focus');
    currentFocused.forEach(el => el.classList.remove('fc-event-focus'));

    info.el.classList.add('fc-event-focus');
}

function focusDate(info: any) {
    document.querySelectorAll('.selected-day, .focused-day')
        .forEach(el => {
            el.classList.remove('selected-day');
            el.classList.remove('focused-day');
        });
    if (info.dayEl) {
        info.dayEl.classList.add('selected-day');
    }
}

function clearFocusDate() {
    document.querySelectorAll('.selected-day, .focused-day')
        .forEach(el => {
            el.classList.remove('selected-day');
            el.classList.remove('focused-day');                      
        });
    document.querySelectorAll('.subcalendar-day-box')
        .forEach(el => el.classList.remove('subcalendar-day-box'));
}

function removeFocusEvent() {
    document.querySelectorAll('.fc-event-focus')
        .forEach(el => el.classList.remove('fc-event-focus'));
}

const normalizeEventForModal = (event: any): EventDetail => {
    const start = formatDate(event.startDate, TimeFormat.DD_MM_YYYY) as string;
    const end = formatDate(event.endDate, TimeFormat.DD_MM_YYYY) as string;

    // Convert to Date objects before calling toISOString()
    const startDateObj = new Date(event.startDate);
    const endDateObj = new Date(event.endDate);

    const derivedStartTime = startDateObj.toISOString().substring(11, 16);
    const derivedEndTime = endDateObj.toISOString().substring(11, 16);

    const startTime24 = event.fullDay ? null : (event.startTime || derivedStartTime);
    const endTime24 = event.fullDay ? null : (event.endTime || derivedEndTime);

    const normalized: EventDetail = {
        id: event.id,
        title: event.title || '',
        startDate: start,
        endDate: end,
        allDay: event.fullDay,
        startTime: startTime24 ? formatTime12HrFrom24HrString(startTime24) : null,
        endTime: endTime24 ? formatTime12HrFrom24HrString(endTime24) : null,
        eventDescription: event.description || '',
        location: event.location || '',
        meetingLink: event.meetingLink || '',
        recurrence: event.recurrence,
        guestList: event.guest || [],
        timeZone: event.timeZone || 'Asia/Kolkata',
        selectedEventDate: event.selectedEventDate,
        calendarId: event.calendarId || event.extendedProps?.calendarId || '',
        calendarName: event.calendarName || event.extendedProps?.calendarName || '',
        calendarColor: event.calendarColor || event.extendedProps?.calendarColor || '',
        eventColor: event.eventColor
    };

    // Server-resolved edit right for this session (from GET /event/get/:id)
    const canEdit = event.canEdit ?? event.extendedProps?.canEdit;
    if (typeof canEdit === 'boolean') normalized.canEdit = canEdit;
    const effectivePermission = event.effectivePermission ?? event.extendedProps?.effectivePermission;
    if (effectivePermission) normalized.effectivePermission = effectivePermission;

    return normalized;
};

function buildRecurrencePayload(
    recurrenceType: string,
    customData?: RecurrenceCustomData
): string | null {
    if (!recurrenceType || recurrenceType === 'doesNotRepeat') return null;

    // If custom data is provided, ensure isCustom is true and return as JSON
    if (customData) {
        const data: any = customData;
        const intervalUnit = data.intervalUnit || recurrenceType;

        const repeatOn = Array.isArray(data.repeatOn)
            ? data.repeatOn
            : Array.isArray(data.weekDay)
                ? data.weekDay
                : [];

        let endCondition: RecurrenceCustomData['endCondition'] | undefined = data.endCondition;
        if (!endCondition && data.recurrenceEnd) {
            if (data.recurrenceEnd === 'never') {
                endCondition = { type: 'never' };
            } else if (data.recurrenceEnd === 'endOn') {
                const untilDate = typeof data.endDate === 'string' && data.endDate
                    ? new Date(`${data.endDate}T00:00:00.000Z`).toISOString()
                    : undefined;
                endCondition = untilDate ? { type: 'on', untilDate } : { type: 'on' };
            } else if (data.recurrenceEnd === 'after') {
                endCondition = {
                    type: 'after',
                    count: typeof data.numberOfOccurrences === 'number' ? data.numberOfOccurrences : undefined,
                };
            }
        }

        const normalized = {
            type: data.type || intervalUnit,
            interval: typeof data.interval === 'number' ? data.interval : 1,
            isCustom: true,
            intervalUnit,
            repeatOn,
            endCondition: endCondition || ({ type: 'never' } as const),
        };

        return JSON.stringify(normalized);
    }

    // Standard recurrence objects for non-custom selections
    const standardRecurrence = {
        type: recurrenceType,
        interval: 1,
        isCustom: false,
        intervalUnit: recurrenceType,
        repeatOn: [],
        endCondition: { type: 'never' as const },
    };

    return JSON.stringify(standardRecurrence);
}

function resolveEventColor(ev: any): string {
    return (
        ev.backgroundColor ||
        ev.eventColor ||
        ev.extendedProps?.eventColor ||
        ev.extendedProps?.calendarColor ||
        ev.calendarColor ||
        '#0097ef'
    );
}

function isAllDayEvent(ev: any): boolean {
    // Tenant APIs often send `fullDay`; personal may send `allDay`.
    return !!(
        ev.allDay ??
        ev.fullDay ??
        ev.extendedProps?.allDay ??
        ev.extendedProps?.fullDay
    );
}

function formatCalendarEvents(events: any[] = []) {
    if (!Array.isArray(events)) return [];

    return events.map(ev => {
        const color = resolveEventColor(ev);
        const allDay = isAllDayEvent(ev);
        const isRecurring = !!ev.rrule || !!ev.extendedProps?.recurrence;

        // DO NOT TOUCH RECURRING EVENTS except date formatting + color/allDay
        if (isRecurring) {
            const startISO =
                formatDate(ev.start, TimeFormat.YYYYMMDD) ||
                formatDate(ev.extendedProps?.startDate, TimeFormat.YYYYMMDD) ||
                formatDate(ev.startDate, TimeFormat.YYYYMMDD);
            const endISO =
                formatDate(ev.end, TimeFormat.YYYYMMDD) ||
                formatDate(ev.extendedProps?.endDate, TimeFormat.YYYYMMDD) ||
                formatDate(ev.endDate, TimeFormat.YYYYMMDD) ||
                startISO;
            if (!startISO) {
                return {
                    ...ev,
                    allDay,
                    backgroundColor: color,
                    borderColor: color,
                };
            }

            // For all-day recurring events, ensure end is next day (exclusive)
            let finalEnd = endISO;
            if (allDay) {
                const normalized = normalizeAllDayEvent(String(startISO), String(endISO));
                if (normalized) {
                    finalEnd = normalized.end;
                }
            }

            return {
                ...ev,
                allDay,
                backgroundColor: color,
                borderColor: color,
                start: startISO,
                end: finalEnd
            };
        }

        // -----------------------
        // NON-RECURRING EVENTS
        // -----------------------

        const startISO =
            formatDate(ev.start, TimeFormat.YYYYMMDD) ||
            formatDate(ev.extendedProps?.startDate, TimeFormat.YYYYMMDD) ||
            formatDate(ev.startDate, TimeFormat.YYYYMMDD);

        const endISO =
            formatDate(ev.extendedProps?.endDate, TimeFormat.YYYYMMDD) ||
            formatDate(ev.endDate, TimeFormat.YYYYMMDD) ||
            formatDate(ev.end, TimeFormat.YYYYMMDD) ||
            startISO;

        if (!startISO) {
            return {
                ...ev,
                allDay,
                backgroundColor: color,
                borderColor: color,
            };
        }

        if (allDay) {
            // Prefer already-normalized YYYY-MM-DD; fall back to raw API dates.
            const normalized =
                normalizeAllDayEvent(String(startISO), String(endISO)) ||
                normalizeAllDayEvent(
                    ev.extendedProps?.startDate || ev.start,
                    ev.extendedProps?.endDate || ev.end
                );

            if (!normalized) {
                return {
                    ...ev,
                    allDay: true,
                    backgroundColor: color,
                    borderColor: color,
                    start: startISO,
                    end: endISO || startISO,
                };
            }

            return {
                ...ev,
                allDay: true,
                backgroundColor: color,
                borderColor: color,
                start: normalized.start,
                end: normalized.end
            };
        }

        const rawStartTime = ev.extendedProps?.startTime || ev.startTime || "00:00";
        const rawEndTime = ev.extendedProps?.endTime || ev.endTime || "23:59";
        // Accept "HH:mm" or "HH:mm:ss"; strip seconds if present
        const startTime = String(rawStartTime).slice(0, 5);
        const endTime = String(rawEndTime).slice(0, 5);

        const startMoment = moment(`${startISO}T${startTime}`, "YYYY-MM-DDTHH:mm", true);
        const endMoment = moment(`${endISO}T${endTime}`, "YYYY-MM-DDTHH:mm", true);

        // Invalid times → fall back to date-only so month view still paints the event
        if (!startMoment.isValid() || !endMoment.isValid()) {
            return {
                ...ev,
                allDay: false,
                backgroundColor: color,
                borderColor: color,
                start: `${startISO}T${startTime}:00`,
                end: `${endISO}T${endTime}:00`,
            };
        }

        return {
            ...ev,
            allDay: false,
            backgroundColor: color,
            borderColor: color,
            start: startMoment.toISOString(),
            end: endMoment.toISOString()
        };
    });
}

function normalizeAllDayEvent(start: string, end?: string) {
    if (!start) return null;

    // Tenant/personal payloads may use DD-MM-YYYY, YYYY-MM-DD, or ISO datetimes
    const startDate = moment(
        start,
        ["DD-MM-YYYY", "YYYY-MM-DD", moment.ISO_8601],
        true
    );
    if (!startDate.isValid()) return null;

    let endDate = end
        ? moment(end, ["DD-MM-YYYY", "YYYY-MM-DD", moment.ISO_8601], true)
        : startDate.clone();

    if (!endDate.isValid()) {
        endDate = startDate.clone();
    }

    if (endDate.isSame(startDate, 'day')) {
        endDate = endDate.clone().add(1, 'day');
    } else {
        // FullCalendar allDay end is exclusive
        endDate = endDate.clone().add(1, 'day');
    }

    return {
        start: startDate.format("YYYY-MM-DD"),
        end: endDate.format("YYYY-MM-DD")
    };
}

const normalizeGuests = (guestList: any): Guest[] => {
    if (!Array.isArray(guestList)) return [];

    return guestList
        .map((guest: any): Guest | null => {
            if (!guest) return null;

            // Handle string format
            if (typeof guest === 'string') {
                const parsed = parseEmailAddress(guest);
                if (!parsed.email) return null;
                return { name: parsed.name, email: parsed.email };
            }

            // Handle object format
            if (typeof guest === 'object') {
                const email = guest.email || '';
                const name = guest.name || '';
                const partstat = guest.partstat || guest.status || guest.responseStatus || guest.rsvp;

                const parsed = parseEmailAddress(email);
                if (!parsed.email) return null;

                return {
                    name: name || parsed.name,
                    email: parsed.email,
                    partstat,
                };
            }

            return null;
        })
        .filter(Boolean) as Guest[];
};

const filterGuestByEmail = (guests: string[], emailToRemove: string): string[] => {
    return guests.filter((guest: string) => {
        const parsed = parseEmailAddress(guest);
        return parsed.email !== emailToRemove;
    });
};

export interface TimeOptionConfig {
    interval?: 15 | 30 | 60;
    format?: '12h' | '24h';
}

const generateTimeOptions = ({
    interval = 15,
    format = '12h',
}: TimeOptionConfig = {}) => {
    const times: string[] = [];

    for (let h = 0; h < 24; h++) {
        for (let m = 0; m < 60; m += interval) {
            if (format === '24h') {
                times.push(
                    `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
                );
            } else {
                const hour12 = h % 12 || 12;
                const ampm = h < 12 ? 'AM' : 'PM';
                times.push(
                    `${hour12.toString().padStart(2, '0')}:${m
                        .toString()
                        .padStart(2, '0')} ${ampm}`
                );
            }
        }
    }

    return times;
};


function formatSearchEventDateTime(event: {
    date?: string;
    startDate?: string;
    fullDay?: boolean;
    allDay?: boolean;
    startTime?: string | null;
}): string {
    const dateSource = event.date || event.startDate;
    if (!dateSource) return '';

    const dayLabel = formatDate(dateSource, TimeFormat.CALENDAR_SEARCH_DAY);
    const startTime = typeof event.startTime === 'string' ? event.startTime.trim() : '';
    // const isAllDay = !!(event.fullDay || event.allDay) || !startTime;

    // if (isAllDay) {
    //     return `${dayLabel} · All day`;
    // }

    const timeLabel = formatTime12HrFrom24HrString(startTime);
    return timeLabel ? `${dayLabel} · ${timeLabel}` : `${dayLabel}`;
}

/** Flatten `{ date, events[] }` search API groups into individual event rows. */
function flattenSearchEventGroups(allEvents: any[] = []) {
    if (!Array.isArray(allEvents)) return [];

    return allEvents.flatMap((group) => {
        if (!group || !Array.isArray(group.events)) return [];
        return group.events.map((event: any) => ({
            ...event,
            date: group.date,
        }));
    });
}

/** Convert `{ date, events[] }[]` search API groups into a date-keyed map for All Events list. */
function groupSearchEventsByDate(allEvents: any[] = []): Record<string, any[]> {
    if (!Array.isArray(allEvents)) {
        if (allEvents && typeof allEvents === 'object') {
            return allEvents as Record<string, any[]>;
        }
        return {};
    }

    return allEvents.reduce((acc: Record<string, any[]>, group) => {
        if (group?.date && Array.isArray(group.events)) {
            acc[group.date] = group.events;
        }
        return acc;
    }, {});
}

export { buildRecurrencePayload, clearFocusDate, filterGuestByEmail, flattenSearchEventGroups, focusDate, focusEvent, formatCalendarEvents, formatSearchEventDateTime, generateTimeOptions, groupSearchEventsByDate, normalizeEventForModal, normalizeGuests, removeFocusEvent };
