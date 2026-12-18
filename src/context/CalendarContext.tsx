import type { CalendarApi } from '@fullcalendar/core'
import FullCalendar from '@fullcalendar/react';
import type { CalendarEvent, EventDetail, UserCalendar } from '@models/CalendarModels';
import type { ApiResponse } from '@models/Response';
import { useAccount } from '@context/AccountContext';
import { getActiveAccountId } from '@services/apiService';
import { getAllEvents } from '@services/calendar/calendarService';
import { getCalendars } from '@services/calendar/calendarsService';
import { clearFocusDate, formatCalendarEvents } from '@utils/calendarUtil';
import { markReadOnlyEvents } from '@utils/calendarPermissionUtil';
import {
    eventBelongsToCalendar,
    eventMatchesId,
    formatLiveEvent,
    type CalendarLiveEventPayload,
} from '@utils/calendarLiveSyncUtil';
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { userStorage } from '@utils/userStorage';
export type CalendarView = 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay'

export interface FetchCalendarsOptions {
    resetSelection?: boolean;
    ensureSelectedIds?: string[];
}

interface CalendarContextType {
    mainCalendarRef: React.RefObject<FullCalendar | null>
    sidebarCalendarRef: React.RefObject<FullCalendar | null>

    goPrev: () => void
    goNext: () => void
    goToday: () => void
    changeView: (view: CalendarView) => void
    resetLastClickedDate: () => void
    registerResetLastClickedDate: (fn: () => void) => void
    calendarTitle: string
    setCalendarTitle: (title: string) => void
    calendarView: CalendarView
    setCalendarView: (view: CalendarView) => void
    /** Latest desired view (survives mount races with FullCalendar initialView). */
    calendarViewRef: React.RefObject<CalendarView>
    /** Date to keep when remounting FullCalendar after a Week/Month/Day switch. */
    viewAnchorDateRef: React.MutableRefObject<Date>
    selectedEvent: EventDetail | null
    setSelectedEvent: (event: EventDetail | null) => void

    // Event management
    events: CalendarEvent[]
    setEvents: (events: CalendarEvent[]) => void
    getAllEventList: (calendarApi?: CalendarApi) => Promise<void>,
    clearCalendarData: () => void,
    calendarAllSearchedEvents: CalendarEvent[] | Record<string, any[]>,
    setCalendarAllSearchedEvents: (events: CalendarEvent[] | Record<string, any[]>) => void,
    isCalendarAllSearchActive: boolean,
    setIsCalendarAllSearchActive: (active: boolean) => void,
    exitCalendarAllSearch: () => void,
    resetSearchState: () => void,

    // User calendars
    calendars: UserCalendar[],
    selectedCalendarIds: string[],
    calendarsLoaded: boolean,
    fetchCalendars: (options?: FetchCalendarsOptions) => Promise<UserCalendar[]>,
    toggleCalendarVisibility: (calendarId: string) => void,
    setCalendarVisible: (calendarId: string, visible: boolean) => void,
    removeCalendarLocally: (calendarId: string) => void,
    upsertLiveEvent: (calendarId: string, eventId: string, event: CalendarLiveEventPayload) => void,
    removeLiveEvent: (eventId: string) => void,

    // Search state
    searchText: string,
    setSearchText: (text: string) => void,
    searchResults: CalendarEvent[],
    setSearchResults: (results: CalendarEvent[]) => void,
    noResult: boolean,
    setNoResult: (noResult: boolean) => void,
    isSearchResultDropdownOpen: boolean,
    setIsSearchResultDropdownOpen: (open: boolean) => void,
    isSidebarCalendarOpen: boolean,
    setIsSidebarCalendarOpen: (open: boolean) => void
}

export const CalendarContext = createContext<CalendarContextType | undefined>(undefined)

export const useCalendar = () => {
    const ctx = useContext(CalendarContext)
    if (!ctx) {
        throw new Error('useCalendar must be used inside CalendarProvider')
    }
    return ctx
}

const sortCalendars = (list: UserCalendar[]): UserCalendar[] => {
    return [...list].sort((a, b) => {
        if (a.isDefault && !b.isDefault) return -1
        if (!a.isDefault && b.isDefault) return 1
        return a.name.localeCompare(b.name)
    })
}

const sameIdSet = (a: string[], b: string[]): boolean => {
    if (a.length !== b.length) return false
    const setB = new Set(b)
    return a.every((id) => setB.has(id))
}

// FullCalendar's rrule plugin only understands "mo", "tu"... Full names like "monday" crash it.
const normalizeWeekdays = (list: CalendarEvent[]): CalendarEvent[] =>
    list.map((event: any) => {
        const days = event.rrule?.byweekday
        if (!Array.isArray(days)) return event
        return {
            ...event,
            rrule: {
                ...event.rrule,
                byweekday: days.map((day: any) =>
                    typeof day === 'string' ? day.replace(/^(mo|tu|we|th|fr|sa|su)[a-z]*day$/i, '$1').toLowerCase() : day
                ),
            },
        }
    })

export const CalendarProvider = ({ children }: { children: ReactNode }) => {
    const { activeAccountId } = useAccount()
    const mainCalendarRef = useRef<FullCalendar | null>(null)
    const sidebarCalendarRef = useRef<FullCalendar | null>(null)
    const requestIdRef = useRef(0)
    const calendarsRequestIdRef = useRef(0)
    const selectedCalendarIdsRef = useRef<string[]>([])
    const calendarsLoadedRef = useRef(false)
    const [calendarTitle, setCalendarTitle] = useState(() =>
        new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    );
    const [calendarView, setCalendarViewState] = useState<CalendarView>('dayGridMonth');
    const calendarViewRef = useRef<CalendarView>('dayGridMonth')
    const viewAnchorDateRef = useRef<Date>(new Date())
    const setCalendarView = useCallback((view: CalendarView) => {
        calendarViewRef.current = view
        setCalendarViewState(view)
    }, [])
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [selectedEvent, setSelectedEvent] = useState<EventDetail | null>(null)
    const [calendarAllSearchedEvents, setCalendarAllSearchedEvents] = useState<CalendarEvent[] | Record<string, any[]>>([]);
    const [isCalendarAllSearchActive, setIsCalendarAllSearchActive] = useState(false)
    const [searchText, setSearchText] = useState('')
    const [searchResults, setSearchResults] = useState<CalendarEvent[]>([])
    const [noResult, setNoResult] = useState(false)
    const [isSearchResultDropdownOpen, setIsSearchResultDropdownOpen] = useState(false)
    const [isSidebarCalendarOpen, setIsSidebarCalendarOpen] = useState(true)
    const [calendars, setCalendars] = useState<UserCalendar[]>([])
    const [selectedCalendarIds, setSelectedCalendarIds] = useState<string[]>([])
    const [calendarsLoaded, setCalendarsLoaded] = useState(false)
    const calendarsRef = useRef<UserCalendar[]>([])

    selectedCalendarIdsRef.current = selectedCalendarIds
    calendarsLoadedRef.current = calendarsLoaded
    calendarsRef.current = calendars

    const resetSearchState = useCallback(() => {
        setSearchText('')
        setSearchResults([])
        setNoResult(false)
        setIsSearchResultDropdownOpen(false)
    }, [])

    const clearCalendarEventSources = useCallback(() => {
        const api = mainCalendarRef.current?.getApi()
        if (!api) return
        api.getEventSources().forEach((source) => source.remove())
    }, [])

    const clearCalendarData = useCallback(() => {
        requestIdRef.current += 1
        calendarsRequestIdRef.current += 1
        setEvents([])
        setSelectedEvent(null)
        setCalendarAllSearchedEvents([])
        setIsCalendarAllSearchActive(false)
        setCalendars([])
        setSelectedCalendarIds([])
        selectedCalendarIdsRef.current = []
        setCalendarsLoaded(false)
        calendarsLoadedRef.current = false
        resetSearchState()
        clearCalendarEventSources()
    }, [resetSearchState, clearCalendarEventSources])

    const exitCalendarAllSearch = useCallback(() => {
        setIsCalendarAllSearchActive(false)
        setCalendarAllSearchedEvents([])
        resetSearchState()
        // Restore calendar layout after it becomes visible again
        requestAnimationFrame(() => {
            mainCalendarRef.current?.getApi()?.updateSize()
        })
    }, [resetSearchState])

    const getAllEventList = useCallback(async (calendarApi?: CalendarApi) => {
        if (!calendarsLoadedRef.current) return

        const api = calendarApi ?? mainCalendarRef.current?.getApi()
        if (!api) return

        const start = api.view.activeStart?.toISOString()
        const end = api.view.activeEnd?.toISOString()

        if (!start || !end) return

        const requestId = ++requestIdRef.current
        const accountIdAtStart = getActiveAccountId()
        const calendarIds = selectedCalendarIdsRef.current

        try {
            const response: ApiResponse<CalendarEvent[]> = await getAllEvents({ start, end, calendarIds })
            if (requestId !== requestIdRef.current) return
            if (accountIdAtStart !== getActiveAccountId()) return

            if (response.statusCode === 200) {
                // Tenant/personal payloads may be a bare array or nested under data.events / allEvents
                const raw = response.data as any
                const list: CalendarEvent[] = Array.isArray(raw)
                    ? raw
                    : Array.isArray(raw?.events)
                        ? raw.events
                        : Array.isArray(raw?.allEvents)
                            ? raw.allEvents
                            : []

                const formattedEvents = normalizeWeekdays(formatCalendarEvents(list))
                // State keeps the unmarked events; read-only flags are applied
                // per render pass so they follow capability changes.
                setEvents(formattedEvents)

                const existingSources = api.getEventSources()
                existingSources.forEach(source => source.remove())

                if (formattedEvents.length > 0) {
                    api.addEventSource(markReadOnlyEvents(formattedEvents, calendarsRef.current))
                }

                // Month dayGrid sometimes needs a size pass after sources change
                requestAnimationFrame(() => {
                    api.updateSize()
                })
            } else {
                setEvents([])
                api.getEventSources().forEach((source) => source.remove())
            }
        } catch (error) {
            if (requestId !== requestIdRef.current) return
            console.error('Failed to fetch events:', error)
            setEvents([])
            api.getEventSources().forEach((source) => source.remove())
        }
    }, []);

    const fetchCalendars = useCallback(async (options?: FetchCalendarsOptions): Promise<UserCalendar[]> => {
        if (!userStorage.getItem('token')) return []

        const requestId = ++calendarsRequestIdRef.current
        const accountIdAtStart = getActiveAccountId()

        try {
            const response = await getCalendars()
            if (requestId !== calendarsRequestIdRef.current) return []
            // Skip stale mailbox results, but keep the bootstrap response
            // (header is often still null when the first reload request starts).
            if (accountIdAtStart && accountIdAtStart !== getActiveAccountId()) return []

            if (response.statusCode === 200) {
                const list = sortCalendars(response.data?.calendars || [])
                const allIds = list.map((calendar) => calendar._id)
                setCalendars(list)
                setSelectedCalendarIds((prev) => {
                    let next: string[]
                    if (options?.resetSelection || prev.length === 0) {
                        next = allIds
                    } 
                    else {     
                        const kept = prev.filter((id) => allIds.includes(id))
                        const extra = (options?.ensureSelectedIds || []).filter((id) => allIds.includes(id))
                        next = [...new Set([...kept, ...extra])]
                    }                       
                    if (sameIdSet(prev, next)) return prev
                    selectedCalendarIdsRef.current = next
                    return next                                 
                }) 
                calendarsLoadedRef.current = true
                setCalendarsLoaded(true)
                return list
            }                     
                                       
            return []                   
        } catch (error) {
            if (requestId !== calendarsRequestIdRef.current) return []
            console.error('Failed to fetch calendars:', error)
            return []
        }
    }, [])

    const toggleCalendarVisibility = useCallback((calendarId: string) => {
        setSelectedCalendarIds((prev) => {
            const next = prev.includes(calendarId)
                ? prev.filter((id) => id !== calendarId)            
                : [...prev, calendarId]
            selectedCalendarIdsRef.current = next
            return next
        })
    }, [])

    const setCalendarVisible = useCallback((calendarId: string, visible: boolean) => {
        setSelectedCalendarIds((prev) => {
            const isSelected = prev.includes(calendarId)
            if (visible === isSelected) return prev
            const next = visible ? [...prev, calendarId] : prev.filter((id) => id !== calendarId)
            selectedCalendarIdsRef.current = next
            return next
        })
    }, [])

    const syncMainEventSource = useCallback((nextEvents: CalendarEvent[]) => {
        const api = mainCalendarRef.current?.getApi()
        if (!api) return
        api.getEventSources().forEach((source) => source.remove())
        if (nextEvents.length > 0) {
            api.addEventSource(markReadOnlyEvents(normalizeWeekdays(nextEvents), calendarsRef.current))
        }
    }, [])

    const removeCalendarLocally = useCallback((calendarId: string) => {
        setCalendars((prev) => prev.filter((calendar) => calendar._id !== calendarId))
        setSelectedCalendarIds((prev) => {
            const next = prev.filter((id) => id !== calendarId)
            selectedCalendarIdsRef.current = next
            return next
        })
        setSelectedEvent((prev) => (prev?.calendarId === calendarId ? null : prev))
        setEvents((prev) => {
            const next = prev.filter((event) => !eventBelongsToCalendar(event, calendarId))
            syncMainEventSource(next)
            return next
        })
    }, [syncMainEventSource])

    const upsertLiveEvent = useCallback((
        calendarId: string,
        eventId: string,
        event: CalendarLiveEventPayload
    ) => {
        if (!selectedCalendarIdsRef.current.includes(calendarId)) return

        // Recurring payloads are safer via a full range refresh.
        if (event.recurrence) {
            void getAllEventList()
            return
        }

        const calendar = calendarsRef.current.find((item) => item._id === calendarId)
        const formatted = formatLiveEvent(event, eventId, calendar)
        if (!formatted) {
            void getAllEventList()
            return
        }

        setEvents((prev) => {
            const without = prev.filter((item) => !eventMatchesId(item, eventId))
            const next = [...without, formatted]
            syncMainEventSource(next)  
            return next                  
        })

        setSelectedEvent((prev) => {    
            if (!prev || String(prev.id) !== String(eventId)) return prev
            return {
                ...prev,
                title: event.title ?? prev.title,
                calendarId: event.calendarId || prev.calendarId,
                eventColor: event.eventColor ?? prev.eventColor,
                location: event.location ?? prev.location,
                eventDescription: event.description ?? prev.eventDescription,
            }
        })
    }, [getAllEventList, syncMainEventSource])

    const removeLiveEvent = useCallback((eventId: string) => {
        setSelectedEvent((prev) => {
            if (!prev) return prev
            if (String(prev.id) === String(eventId)) return null
            return prev
        })
        setEvents((prev) => {
            const next = prev.filter((event) => !eventMatchesId(event, eventId))
            if (next.length === prev.length) return prev
            syncMainEventSource(next)
            return next
        })
    }, [syncMainEventSource])

    // Drop previous account calendars/events as soon as the active mailbox changes.
    useEffect(() => {
        clearCalendarData()
        if (activeAccountId && userStorage.getItem('token')) {
            void fetchCalendars({ resetSelection: true })
        }
    }, [activeAccountId, clearCalendarData, fetchCalendars])

    // Refetch grid events when visibility changes (including first load after calendars arrive).
    useEffect(() => {
        if (!calendarsLoaded) return
        void getAllEventList()
    }, [selectedCalendarIds, calendarsLoaded, getAllEventList])

    // Re-apply read-only flags when calendar capabilities change (e.g. after a
    // permission_updated socket event refetches /calendar/get).
    const eventsRef = useRef<CalendarEvent[]>([])
    eventsRef.current = events
    useEffect(() => {
        if (eventsRef.current.length === 0) return
        syncMainEventSource(eventsRef.current)
    }, [calendars, syncMainEventSource])

    let resetLastClickedDateFn: (() => void) | null = null

    const registerResetLastClickedDate = useCallback((fn: () => void) => {
        resetLastClickedDateFn = fn
    }, [])

    const resetLastClickedDate = useCallback(() => {
        if (resetLastClickedDateFn) {
            resetLastClickedDateFn()
        }
    }, [])

    const applyMainView = useCallback((view: CalendarView) => {
        const api = mainCalendarRef.current?.getApi()
        if (!api) return false
        if (api.view.type !== view) {
            api.changeView(view)
        }
        requestAnimationFrame(() => {
            mainCalendarRef.current?.getApi()?.updateSize()
        })
        return true
    }, [])

    const goPrev = useCallback(() => {
        if (isCalendarAllSearchActive) {
            exitCalendarAllSearch()
        }

        const mainApi = mainCalendarRef.current?.getApi()
        const sidebarApi = sidebarCalendarRef.current?.getApi()
        if (!mainApi) return

        clearFocusDate()

        const activeView = (mainApi.view.type as CalendarView) || calendarViewRef.current

        // Day view title shows month only, so navigate by month (same day-of-month)
        if (activeView === 'timeGridDay') {
            const current = mainApi.getDate()
            const year = current.getFullYear()
            const month = current.getMonth() - 1
            const day = current.getDate()                    
            const lastDayOfTargetMonth = new Date(year, month + 1, 0).getDate()
            const target = new Date(year, month, Math.min(day, lastDayOfTargetMonth))
            mainApi.gotoDate(target)
            sidebarApi?.gotoDate(target)
            return
        }                                   
                                         
        mainApi.prev()
        sidebarApi?.gotoDate(mainApi.getDate())
    }, [isCalendarAllSearchActive, exitCalendarAllSearch])

    const goNext = useCallback(() => {
        if (isCalendarAllSearchActive) {
            exitCalendarAllSearch()
        }

        const mainApi = mainCalendarRef.current?.getApi()
        const sidebarApi = sidebarCalendarRef.current?.getApi()
        if (!mainApi) return

        clearFocusDate()

        const activeView = (mainApi.view.type as CalendarView) || calendarViewRef.current
        
        if (activeView === 'timeGridDay') {     
            const current = mainApi.getDate()
            const year = current.getFullYear()
            const month = current.getMonth() + 1
            const day = current.getDate()
            const lastDayOfTargetMonth = new Date(year, month + 1, 0).getDate()
            const target = new Date(year, month, Math.min(day, lastDayOfTargetMonth))
            mainApi.gotoDate(target)
            sidebarApi?.gotoDate(target)
            return
        }

        mainApi.next()
        sidebarApi?.gotoDate(mainApi.getDate())
    }, [isCalendarAllSearchActive, exitCalendarAllSearch])

    const goToday = useCallback(() => {
        if (isCalendarAllSearchActive) {
            exitCalendarAllSearch()
        }

        viewAnchorDateRef.current = new Date();
        setCalendarView('dayGridMonth');
        mainCalendarRef.current?.getApi()?.today();
        sidebarCalendarRef.current?.getApi()?.today();
        applyMainView('dayGridMonth');
        document.querySelector('.Calendar-main #sidebar-calendar .subcalendar-day-box')?.classList.remove('subcalendar-day-box');
        resetLastClickedDate();
    }, [resetLastClickedDate, isCalendarAllSearchActive, exitCalendarAllSearch, applyMainView, setCalendarView])

    const changeView = useCallback((view: CalendarView) => {
        if (!view) return
        if (isCalendarAllSearchActive) {
            exitCalendarAllSearch()
        }

        const api = mainCalendarRef.current?.getApi()
        if (api) {
            viewAnchorDateRef.current = api.getDate()
        }

        setCalendarView(view)
        applyMainView(view)

        if (view !== 'timeGridDay') {
            document.querySelectorAll('.subcalendar-day-box').forEach(element => {
                element.classList.remove('subcalendar-day-box');
            });
        }

    }, [isCalendarAllSearchActive, exitCalendarAllSearch, applyMainView, setCalendarView])

    const value: CalendarContextType = {
        mainCalendarRef,
        sidebarCalendarRef,
        goPrev,
        goNext,
        goToday,
        changeView,
        resetLastClickedDate,
        registerResetLastClickedDate,
        calendarTitle,
        setCalendarTitle,
        calendarView,
        setCalendarView,
        calendarViewRef,
        viewAnchorDateRef,
        events,
        setEvents,
        getAllEventList,
        clearCalendarData,
        selectedEvent,
        setSelectedEvent,
        isCalendarAllSearchActive,
        setIsCalendarAllSearchActive,
        exitCalendarAllSearch,
        calendarAllSearchedEvents,
        setCalendarAllSearchedEvents,
        resetSearchState,
        calendars,
        selectedCalendarIds,
        calendarsLoaded,
        fetchCalendars,
        toggleCalendarVisibility,           
        setCalendarVisible,                          
        removeCalendarLocally,
        upsertLiveEvent,
        removeLiveEvent,
        // Search state
        searchText,
        setSearchText,
        searchResults,
        setSearchResults,
        noResult,
        setNoResult,
        isSearchResultDropdownOpen,
        setIsSearchResultDropdownOpen,
        isSidebarCalendarOpen,
        setIsSidebarCalendarOpen
    }

    return (
        <CalendarContext.Provider value={value}>
            {children}
        </CalendarContext.Provider>
    )
}