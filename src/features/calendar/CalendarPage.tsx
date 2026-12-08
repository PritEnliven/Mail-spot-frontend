import CalendarAllEventList from '@components/ui/calendar/CalendarAllEventList'
import CalendarList from '@components/ui/calendar/CalendarList'
import InteractiveIcon from '@components/ui/InteractiveIcon'
import { useCalendar, type CalendarView } from '@context/CalendarContext'
import { useMailData } from '@context/MailDataContext'
import { useMailUI } from '@context/MailUIContext'
import { useScreen } from '@context/ScreenContext'
import type { DatesSetArg } from '@fullcalendar/core'
import FullCalendar from '@fullcalendar/react'
import { pageStyles, usePageStylesheet } from '@hooks/usePageStyleSheet'
import { useSocketEvent } from '@hooks/useSocket'
import { showError } from '@components/ui/toast/toastNotification'
import { getEventById } from '@services/calendar/calendarService'
import { focusDate, focusEvent, normalizeEventForModal } from '@utils/calendarUtil'
import { writableCalendars } from '@utils/calendarPermissionUtil'
import chevronDownIcon from '@images/chevron-down-icon.svg'
import chevronDownIconHover from '@images/chevron-down-icon-hover.svg'
import chevronUpIcon from '@images/chevron-up-icon.svg'
import chevronUpIconHover from '@images/chevron-up-icon-hover.svg'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createMainCalendarConfig, createSidebarCalendarConfig } from '../../config/fullCalendar.config'


function CalendarPage() {
    const cssLoaded = usePageStylesheet([pageStyles.calendarCss, pageStyles.responsiveCss]);

    const { setBoxName } = useMailData()
    const {
        mainCalendarRef,
        sidebarCalendarRef,
        setCalendarTitle,
        calendarTitle,
        calendarView,
        setCalendarView,
        viewAnchorDateRef,
        getAllEventList,
        calendars,
        fetchCalendars,
        registerResetLastClickedDate,
        isCalendarAllSearchActive,
        setSelectedEvent,
        isSidebarCalendarOpen,
        setIsSidebarCalendarOpen,
        exitCalendarAllSearch,
    } = useCalendar()
    const { openModal } = useMailUI()
    const { isMobilebig } = useScreen()
    const titleRef = useRef<HTMLDivElement | null>(null);
    const popoverObserverRef = useRef<MutationObserver | null>(null)
    const lastClickedDateRef = useRef<string | null>(null)
    const [currentDateRange, setCurrentDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' })
    const [isCalendarReady, setIsCalendarReady] = useState(false)

    const toggleCalendarFullscreen = useCallback(() => {
        if (!isMobilebig) return
        setIsSidebarCalendarOpen(!isSidebarCalendarOpen)
    }, [isMobilebig, isSidebarCalendarOpen, setIsSidebarCalendarOpen])

    useEffect(() => {
        if (!isMobilebig || !isCalendarReady) return
        requestAnimationFrame(() => {
            mainCalendarRef.current?.getApi()?.updateSize()
        })
    }, [isSidebarCalendarOpen, isMobilebig, isCalendarReady, mainCalendarRef])

    const setupMorePopoverObserver = () => {
        if (popoverObserverRef.current) return;

        popoverObserverRef.current = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (node.nodeType === 1 && (node as HTMLElement).classList.contains('fc-more-popover')) {
                        const popover = node as HTMLElement;

                        popover.style.visibility = 'hidden';

                        requestAnimationFrame(() => {
                            const popRect = popover.getBoundingClientRect();
                            const viewportHeight = window.innerHeight;
                            const viewportWidth = window.innerWidth;

                            let currentTop = window.scrollY + popRect.top;
                            let currentLeft = window.scrollX + popRect.left;

                            let newTop = currentTop;
                            let newLeft = currentLeft;

                            if (popRect.bottom > viewportHeight) {
                                newTop -= (popRect.bottom - viewportHeight + 10);
                            }

                            if (popRect.right > viewportWidth) {
                                newLeft -= (popRect.right - viewportWidth + 10);
                            }

                            if (newLeft < 0) newLeft = 10;

                            popover.style.position = 'fixed';
                            popover.style.top = `${newTop - window.scrollY}px`;
                            popover.style.left = `${newLeft - window.scrollX}px`;
                            popover.style.visibility = 'visible';
                        });
                    }
                }
            }
        });

        popoverObserverRef.current.observe(document.body, {
            childList: true,
            subtree: true,
        });
    };

    useEffect(() => {
        setBoxName('calendar')
        void fetchCalendars()

        if (registerResetLastClickedDate) {
            registerResetLastClickedDate(() => {
                lastClickedDateRef.current = null
            })
        }
    }, [setBoxName, fetchCalendars, registerResetLastClickedDate])

    useEffect(() => {
        if (!cssLoaded || !isCalendarReady) return
        if (!mainCalendarRef.current) return

        setupMorePopoverObserver()

        const setupSidebarClickHandler = () => {
            const sidebarCalendarEl = document.querySelector('#sidebar-calendar .fc-daygrid')
            if (!sidebarCalendarEl) return

            const handleClick = function (ev: Event) {
                let target = ev.target as HTMLElement;
                while (target && !target.classList.contains('fc-daygrid-day')) {
                    target = target.parentElement as HTMLElement;
                }
                if (target) {
                    const dateStr = target.getAttribute('data-date');
                    if (dateStr && mainCalendarRef.current) {
                        // Leave all-results view so main calendar can respond
                        exitCalendarAllSearch()

                        const calendar = mainCalendarRef.current.getApi();

                        if (lastClickedDateRef.current === dateStr) {
                            calendar.changeView('timeGridDay', dateStr);
                            setCalendarView('timeGridDay');
                            const dayTopLink = target.querySelector('.fc-daygrid-day-top a');
                            if (dayTopLink) {
                                dayTopLink.classList.add('subcalendar-day-box');
                            }
                        } else {
                            document.querySelectorAll('.fc-daygrid-day').forEach(day => {
                                const dayTopLink = day.querySelector('.fc-daygrid-day-top a');
                                if (dayTopLink) {
                                    dayTopLink.classList.remove('subcalendar-day-box');
                                }
                            });

                            const dayTopLink = target.querySelector('.fc-daygrid-day-top a');
                            if (dayTopLink) {
                                dayTopLink.classList.add('subcalendar-day-box');
                            }

                            lastClickedDateRef.current = dateStr;
                            calendar.gotoDate(dateStr);

                            const sidebarApi = sidebarCalendarRef.current?.getApi();
                            const viewStart = sidebarApi?.view.currentStart;
                            const [yearStr, monthStr] = dateStr.split('-');
                            const clickedYear = Number(yearStr);
                            const clickedMonthIndex = Number(monthStr) - 1;
                            const isOtherMonth =
                                target.classList.contains('fc-day-other') ||
                                (viewStart != null &&
                                    (clickedYear !== viewStart.getFullYear() ||
                                        clickedMonthIndex !== viewStart.getMonth()));

                            // Advance mini-calendar when an adjacent-month date is clicked
                            if (isOtherMonth && sidebarApi) {
                                sidebarApi.gotoDate(dateStr);
                                requestAnimationFrame(() => {
                                    const newDay = document.querySelector(
                                        `#sidebar-calendar .fc-daygrid-day[data-date="${dateStr}"]`
                                    );
                                    const dayTopLink = newDay?.querySelector('.fc-daygrid-day-top a');
                                    dayTopLink?.classList.add('subcalendar-day-box');
                                });
                            }
                        }
                    }
                }
            };

            sidebarCalendarEl.addEventListener('click', handleClick);

            return () => {
                sidebarCalendarEl.removeEventListener('click', handleClick);
            };
        };

        const timeoutId = setTimeout(setupSidebarClickHandler, 100);

        return () => {
            popoverObserverRef.current?.disconnect()
            popoverObserverRef.current = null
            clearTimeout(timeoutId)
        }
    }, [cssLoaded, isCalendarReady, mainCalendarRef, sidebarCalendarRef, setCalendarView, exitCalendarAllSearch])

    useEffect(() => {
        if (!cssLoaded || !isCalendarAllSearchActive) return
        setIsCalendarReady(true)
    }, [cssLoaded, isCalendarAllSearchActive])

    useEffect(() => {
        if (!cssLoaded || isCalendarReady) return
        const timeoutId = window.setTimeout(() => setIsCalendarReady(true), 1500)
        return () => window.clearTimeout(timeoutId)
    }, [cssLoaded, isCalendarReady])

    useEffect(() => {
        if (!isCalendarReady) return
        const todayBtn = document.getElementById('btnToday')
        if (todayBtn && sidebarCalendarRef.current) {
            const handleTodayClick = () => {
                sidebarCalendarRef.current?.getApi().today()
            }

            todayBtn.addEventListener('click', handleTodayClick)

            return () => {
                todayBtn.removeEventListener('click', handleTodayClick)
            }
        }
    }, [sidebarCalendarRef, isCalendarReady])

    const handleDatesSet = useCallback((info: DatesSetArg) => {
        let title = info.view.title

        if (title.includes('–')) {
            const [first, second] = title.split(' – ')
            const [firstMonth] = first.split(' ')
            const [secondMonth, year] = second.split(' ')

            if (year && firstMonth !== secondMonth) {
                title = `${firstMonth.slice(0, 3)} – ${secondMonth.slice(
                    0,
                    3
                )} ${year}`
            }
        }

        if (titleRef.current) {
            titleRef.current.textContent = title
        }
        setCalendarTitle(title)
        viewAnchorDateRef.current = info.view.calendar.getDate()

        const reported = info.view.type as CalendarView
        setCalendarView(reported)

        const start = info.view.activeStart?.toISOString() || ''
        const end = info.view.activeEnd?.toISOString() || ''
        setCurrentDateRange({ start, end })
        getAllEventList(info.view.calendar)
        setIsCalendarReady(true)
    }, [getAllEventList, setCalendarTitle, setCalendarView, viewAnchorDateRef])

    const handleSidebarDatesSet = useCallback((info: DatesSetArg) => {
        if (titleRef.current) {
            titleRef.current.textContent = info.view.title
        }
    }, [])

    const handleSelect = useCallback(() => {
        mainCalendarRef.current?.getApi().unselect()
    }, [mainCalendarRef])

    const handleEventClick = useCallback(async (info: any) => {
        focusEvent(info)
        const response = await getEventById(info.event.id)
        if (response.statusCode === 200) {
            response.data.event.id = info.event.id;
            const event = normalizeEventForModal(response.data.event)
            event.selectedEventDate = info.event.start;
            setSelectedEvent(event);
            openModal('eventInfo', { event })
            return
        }
        showError(response.message || 'You no longer have access to this event')
        if (response.statusCode === 403 || response.statusCode === 404) {
            void fetchCalendars()
        }
    }, [openModal, setSelectedEvent, fetchCalendars])

    useSocketEvent('event:rsvp', () => {
        void getAllEventList()
    })

    const handleDateClick = useCallback((info: any) => {
        const date = info.date ?? info.dateStr
        const viewStart: Date | undefined = info.view?.currentStart
        const clickedDate: Date | undefined =
            info.date instanceof Date
                ? info.date
                : info.dateStr
                    ? new Date(info.dateStr)
                    : undefined

        const isOtherMonth =
            info.dayEl?.classList.contains('fc-day-other') ||
            (clickedDate != null &&
                viewStart != null &&
                (clickedDate.getFullYear() !== viewStart.getFullYear() ||
                    clickedDate.getMonth() !== viewStart.getMonth()))

        if (isOtherMonth && date != null) {
            info.view.calendar.gotoDate(date)
            sidebarCalendarRef.current?.getApi().gotoDate(date)

            // gotoDate re-renders day cells, so re-apply selection on the new cell
            requestAnimationFrame(() => {
                const newDayEl = document.querySelector(
                    `#calendar .fc-daygrid-day[data-date="${info.dateStr}"]`
                ) as HTMLElement | null
                focusDate({ dayEl: newDayEl })
            })
        } else {
            focusDate(info)
        }

        if (writableCalendars(calendars).length === 0) {
            showError('No writable calendars available')
            return
        }

        openModal('calendarEvent', info)
    }, [calendars, openModal, sidebarCalendarRef])

    // Keep handlers in refs so FullCalendar options stay stable. A new options
    // object on every render was resetting Week/Month/Day and the left month grid.
    const handleDatesSetRef = useRef(handleDatesSet)
    const handleSelectRef = useRef(handleSelect)
    const handleEventClickRef = useRef(handleEventClick)
    const handleDateClickRef = useRef(handleDateClick)
    handleDatesSetRef.current = handleDatesSet
    handleSelectRef.current = handleSelect
    handleEventClickRef.current = handleEventClick
    handleDateClickRef.current = handleDateClick

    const mainCalendarConfig = useMemo(() => createMainCalendarConfig({
        onDatesSet: (arg) => handleDatesSetRef.current(arg),
        onSelect: () => handleSelectRef.current(),
        onEventClick: (arg) => handleEventClickRef.current(arg),
        onDateClick: (info) => handleDateClickRef.current?.(info),
        initialView: calendarView,
    }), [calendarView])

    const sidebarCalendarConfig = useMemo(
        () => createSidebarCalendarConfig(handleSidebarDatesSet),
        [handleSidebarDatesSet]
    )

    const showLoader = !cssLoaded || !isCalendarReady

    return (
        <div className="calendar-body-box d-flex position-relative" style={{ minHeight: 'calc(100vh - 54px)', width: '100%' }}>
            {showLoader && (
                <div
                    className="calendar-loading-overlay"
                    aria-label="Loading calendar"
                    style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#ffffff',
                        zIndex: 5,
                    }}
                >
                    <div
                        className="calendar-loading-spinner"
                        style={{
                            width: 40,
                            height: 40,
                            border: '3px solid #e0e0e0',
                            borderTop: '3px solid #0097ef',
                            borderRadius: '50%',
                            animation: 'spin 0.75s linear infinite',
                        }}
                    />
                </div>
            )}

            {cssLoaded && (
                <div className={`calendar-ready-wrap ${isCalendarReady ? 'is-visible' : ''}`}>
                    <div className={`left-side-calendar-box ${isSidebarCalendarOpen ? '' : 'd-none'}`}>
                        <div className="d-flex align-items-center justify-content-between mb-3">
                            <div id="sidebar-title" ref={titleRef}>
                                {calendarTitle}
                            </div>
                            {/* <div id="sidebar-nav" className="d-flex align-items-center">
                                <button
                                    className="fc-icon-chevron-left-left-box btn-new"
                                    onClick={handleSidebarPrev}
                                />
                                <button
                                    className="fc-icon-chevron-right-left-box btn-new"
                                    onClick={handleSidebarNext}
                                />
                            </div> */}
                        </div>

                        <div className="sidebar" id="sidebar-calendar">
                            <FullCalendar ref={sidebarCalendarRef} {...sidebarCalendarConfig} />
                        </div>
                        <CalendarList />
                    </div>

                    {isMobilebig && (
                        <button
                            type="button"
                            className={`calendar-panel-toggle${isSidebarCalendarOpen ? '' : ' is-collapsed'}`}
                            onClick={toggleCalendarFullscreen}
                            aria-expanded={isSidebarCalendarOpen}
                            aria-label={
                                isSidebarCalendarOpen
                                    ? 'Expand calendar to full screen'
                                    : 'Show month picker and calendars'
                            }
                            title={
                                isSidebarCalendarOpen
                                    ? 'Expand calendar to full screen'
                                    : 'Show month picker and calendars'
                            }
                        >
                            <span className="calendar-panel-toggle__bar" aria-hidden="true" />
                            <span className="calendar-panel-toggle__icon">
                                <InteractiveIcon
                                    defaultIcon={isSidebarCalendarOpen ? chevronUpIcon : chevronDownIcon}
                                    hoverIcon={isSidebarCalendarOpen ? chevronUpIconHover : chevronDownIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="interactive-icon hover-image"
                                    renderAs="img"
                                    tooltip=""
                                />
                            </span>
                            <span className="calendar-panel-toggle__label">
                                {isSidebarCalendarOpen ? 'Full calendar' : 'Month & calendars'}
                            </span>
                        </button>
                    )}

                    <div
                        className={`right-side-calendar-box${!isSidebarCalendarOpen && isMobilebig ? ' is-fullscreen' : ''}`}
                        id="calendar"
                    >
                        <div
                            className="calendar-main-view"
                            style={{
                                display: isCalendarAllSearchActive ? 'none' : 'block',
                                height: '100%',
                                width: '100%',
                            }}
                        >
                            <FullCalendar
                                key={calendarView}
                                ref={mainCalendarRef}
                                {...mainCalendarConfig}
                                initialView={calendarView}
                                initialDate={viewAnchorDateRef.current}
                            />
                        </div>
                        {isCalendarAllSearchActive && (
                            <CalendarAllEventList
                                startDate={currentDateRange.start}
                                endDate={currentDateRange.end}
                            />
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

export default CalendarPage
