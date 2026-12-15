import NoEmailList from '@components/ui/email/NoEmailList';
import MailListGroupHeader from '@components/ui/email/MailListGroupHeader';
import EmailSkeletonLoader from '@components/ui/EmailSkeletonLoader';
import { showError } from '@components/ui/toast/toastNotification';
import { useScreen } from '@context/ScreenContext';
import { useEmailAction } from '@hooks/useEmailAction';
import { useSwipeGesture, type SwipeDirection } from '@hooks/useSwipeGesture';
import { handleEmailDeletion, isLocalBoxName, verifyBoxName } from '@utils/emailUtil';
import { useFlagAction } from '@hooks/useFlagAction';
import { AI_SOURCES_BOX_TITLE, resolveEmailOpenBoxName } from '@utils/aiChatCitationUtil';
import {
    activateFocusedEmailDetailAction,
    clearEmailDetailActionKeyboardFocus,
    ensureEmailDetailActionFocus,
    focusNextEmailDetailAction,
    focusPrevEmailDetailAction,
    moveEmailDetailActionBar,
    isEmailDetailActionKeyboardActive,
    requestOpenFirstThreadEmailForKeyboard,
} from '@utils/emailDetailActionKeyboardUtil';
import { Fragment, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SimpleBar from 'simplebar-react';
import { useMailData, useMailSelection, useMailUI } from '../../context/index';
import EmailRow from '../../features/emails/EmailRow';
import { MAIL_ACTION } from '../../constants/mailAction';
import { getSingleEmailService } from '../../services/email/emailService';
import { useSettings } from '@context/SettingsContext';
import { useShortcutAction } from '@hooks/useShortcutAction';
import EmailDetailSkeletonLoader from '@components/ui/EmailDetailSkeletonLoader';
import { useNavigate } from 'react-router-dom';

// Lazy loaded components
const EmailDetail = lazy(() => import('../../features/emails/EmailDetail'));

const MailBoxPage = () => {
    const emailScrollRef = useRef<HTMLDivElement | null>(null);
    // const { boxName } = useParams<{ boxName: string }>();
    const {
        boxName,
        sidebarState,
        sidebarItems,
        setBoxName,
        fetchEmails,
        emails,
        emailDetailSelected,
        setEmailDetailSelected,
        activeEmailMessageId,
        setActiveEmailMessageId,
        isSidebarDataReady,
        isSidebarLoading,
        readUnreadFilter,
        setReadUnreadFilter,
        boxTitle,
        arrangeBy,
        mailListPage,
        loadMoreEmails,
        isLoadingMoreEmails,
        pagination,
    } = useMailData();
    const isSearchOrFilterMailList =
        boxTitle === 'Search Results' || boxTitle === AI_SOURCES_BOX_TITLE;
    const { selectedEmails } = useMailSelection();
    const {
        setToolbarState,
        isLoading,
        setIsLoading,
        openModal,
        isMailListOpen,
        activeModals,
        closeModal,
        setIsMailListOpen,
        collapsedGroups,
        toggleMailGroup,
        resetCollapsedMailGroups,
        emailListKeyboardFocusId,
        setEmailListKeyboardFocusId,
        isEmailListKeyboardActive,
        setIsEmailListKeyboardActive,
        returnKeyboardFocusToSidebar,
        isAiChatOpen,
        sidebarKeyboardFocusId,
        setSidebarKeyboardFocusId,
    } = useMailUI();
    const { settings } = useSettings();
    const { markAsRead, markAsUnread, deleteEmail } = useEmailAction();
    const { setStarred, setImportant } = useFlagAction();
    const { isDesktop } = useScreen();
    const currentActiveBox = boxName || '';
    const isDraftBox = boxName ? verifyBoxName(boxName, 'draft') : false;
    const simpleBarRef = useRef<any>(null);
    const [isEmailDetailLoading, setIsEmailDetailLoading] = useState(false);
    const navigate = useNavigate();

    useShortcutAction('new_compose', () => openModal('compose'));
    useShortcutAction('go_to_inbox', () => navigate('/mail/INBOX'));

    // Ref to track the current markAsRead timeout
    const markAsReadTimeoutRef = useRef<number | null>(null);
    const swipeNavInFlightRef = useRef(false);
    const scrollMailListToTop = useCallback(() => {
        const scrollEl = simpleBarRef.current?.getScrollElement?.();
        if (scrollEl) {
            scrollEl.scrollTop = 0;
        }
    }, []);

    // After replace-style pagination, reset SimpleBar scroll. Skip while Arrange by
    // infinite-scroll is active so load-more page bumps do not jump to the top.
    useEffect(() => {
        if (arrangeBy) return;
        if (isLoading || isSidebarLoading) return;
        const timeoutId = window.setTimeout(scrollMailListToTop, 0);
        return () => window.clearTimeout(timeoutId);
    }, [arrangeBy, mailListPage, isLoading, isSidebarLoading, scrollMailListToTop]);

    // Outlook-style infinite scroll: load next page near the bottom when arranged
    useEffect(() => {
        if (!arrangeBy) return;

        const SCROLL_THRESHOLD_PX = 280;
        let scrollEl: HTMLElement | null = null;
        let rafId = 0;

        const onScroll = () => {
            if (rafId) return;
            rafId = window.requestAnimationFrame(() => {
                rafId = 0;
                if (!scrollEl) return;
                const { scrollTop, scrollHeight, clientHeight } = scrollEl;
                if (scrollHeight - scrollTop - clientHeight > SCROLL_THRESHOLD_PX) return;
                void loadMoreEmails();
            });
        };

        const attach = () => {
            scrollEl = simpleBarRef.current?.getScrollElement?.() ?? null;
            if (!scrollEl) return false;
            scrollEl.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
            return true;
        };

        let attached = attach();
        const retryId = attached
            ? 0
            : window.setTimeout(() => {
                attached = attach();
            }, 0);

        return () => {
            if (retryId) window.clearTimeout(retryId);
            if (rafId) window.cancelAnimationFrame(rafId);
            scrollEl?.removeEventListener('scroll', onScroll);
        };
    }, [arrangeBy, loadMoreEmails, emails.length, pagination?.hasNextPage, isLoadingMoreEmails]);

    useEffect(() => {
        if (!boxName || !isSidebarDataReady) return;

        // here fetch boxName from url
        const decodedBoxName = decodeURIComponent(boxName);
        //find that boxName from sidebarItems
        const box = sidebarItems.find((item) => item.id === decodedBoxName);
        if (box) {
            setBoxName(box.id);
        }

        let isCancelled = false;
        let isLoading = false;

        const loadEmails = async () => {
            if (isLoading) return;

            setIsLoading(true);
            isLoading = true;

            const pathParts = location.pathname.split('/');
            let urlBoxName: string;

            if (sidebarState.delimiter === '/') {
                // For '/' delimiter, join all parts after '/mail/'
                const mailIndex = pathParts.indexOf('mail');
                if (mailIndex !== -1 && mailIndex + 1 < pathParts.length) {
                    urlBoxName = pathParts.slice(mailIndex + 1).join('/');
                } else {
                    urlBoxName = pathParts[pathParts.length - 1];
                }
            }
            else {
                // Default behavior - take the last part
                urlBoxName = pathParts[pathParts.length - 1];
            }

            // Decode URL-encoded characters (like %20 to space)
            urlBoxName = decodeURIComponent(urlBoxName);

            try {
                await fetchEmails(1, urlBoxName || boxName);
                setTimeout(scrollMailListToTop, 0);
            }
            finally {
                if (!isCancelled) {
                    setIsLoading(false);
                }
                isLoading = false;
            }
        };

        setBoxName(boxName);
        loadEmails();

        if (isDraftBox && emailDetailSelected) {
            openModal('compose');
            setToolbarState({
                showBack: false,
                showSelectAll: true,
                showRefresh: true,
                showDelete: false,
                showMarkAsRead: false,
                showMarkAsUnread: false,
                showMove: false,
            });
        } else {
            setToolbarState({
                showBack: false,
                showSelectAll: true,
                showRefresh: true,
                showDelete: false,
                showMarkAsRead: false,
                showMarkAsUnread: false,
                showMove: false,
            });
        }

        return () => {
            isCancelled = true;
            isLoading = false; // Reset flag when component unmounts
            // Clear any pending markAsRead timeout
            if (markAsReadTimeoutRef.current) {
                clearTimeout(markAsReadTimeoutRef.current);
                markAsReadTimeoutRef.current = null;
            }
        };
    }, [boxName, isSidebarDataReady]);

    const markAsReadUnreadEmailHandler = (messageIds: string[], shouldMarkAsRead: boolean) => {
        if (shouldMarkAsRead) {
            markAsRead(messageIds);
        } else {
            markAsUnread(messageIds);
        }
    }

    const setupDeleteConfirmation = (mesageIds: string[], isDraftEmail: boolean) => {
        // TODO: implement add forward email address modal logic
        openModal('confirmDelete', {
            onConfirm: () => deleteEmailHandler(mesageIds, isDraftEmail)
        })
    }

    const deleteEmailHandler = async (messageIds: string[], isDraftEmail: boolean) => {
        // Check if current box is draft and compose modal is open, then close it
        if (isDraftBox) {
            const composeModal = activeModals.find(modal => modal.type === 'compose');
            if (composeModal) {
                closeModal(composeModal.id);
            }
        }

        return handleEmailDeletion(messageIds, isDraftEmail, {
            deleteFn: deleteEmail,
            successMessage: 'Email deleted successfully',
            errorMessage: 'Failed to delete email'
        });
    }

    const openEmailDetailHandler = useCallback(async (
        currentActiveBox: string,
        uid: number,
        messageId: string,
        isSearch: boolean,
        mongoId?: string,
    ) => {
        // Clear pending mark-as-read from the previously open email before switching
        if (markAsReadTimeoutRef.current) {
            clearTimeout(markAsReadTimeoutRef.current);
            markAsReadTimeoutRef.current = null;
        }

        let loaderTimeout: number | null = window.setTimeout(() => {
            setIsEmailDetailLoading(true);
            loaderTimeout = null;
        }, 200);

        try {
            const isAlreadyViewingEmail = !isDesktop && !!activeEmailMessageId && !isMailListOpen;

            // Keep list browse mode after open — only Home returns to the sidebar.
            setActiveEmailMessageId(messageId);
            // Keep current detail mounted while fetching the next mail so the mobile
            // list header (profile / inbox counts) cannot flash between swipes.
            if (!isAlreadyViewingEmail) {
                setEmailDetailSelected(null);
            }

            if (!isDesktop) {
                setIsMailListOpen(false);
            }

            const payload = {
                current_active_box: currentActiveBox,
                uid,
                messageId,
                isSearch,
                ...(mongoId ? { id: mongoId } : {}),
            };

            let data = await getSingleEmailService(payload);
            // Service returns the error object on failure (e.g. 403) instead of throwing.
            if (!data?.emailList) {
                if (data?.statusCode === 409) {
                    showError(
                        data?.message ||
                        'This email is stored locally and is not available on the mail server.'
                    );
                    return;
                }
                throw new Error(
                    data?.message || `Failed to fetch email detail (status ${data?.statusCode ?? 'unknown'})`
                );
            }

            if (data.isScheduled) {
                data.emailList.isSchedule = true;
            }

            if (boxName && verifyBoxName(boxName, 'draft')) {
                data.emailList.isDraftMail = true;
                data.emailList.draftEmailId = data.emailList.id;
                data.emailList.draftMessageId = data.emailList.messageId;
                openModal('compose', {
                    emailData: data.emailList
                })
            }

            // Prefer list state for fields kept fresh by socket (isSeen, threadCount).
            // get-single-email often returns threadCount: 1 for a reply, which would skip
            // loading the rest of the thread on first open.
            // Also keep list aiLabels when the detail payload omits them.
            const emailInList = emails.find(e => e.messageId === messageId);
            const listThreadCount = emailInList?.threadCount ?? 0;
            const apiThreadCount = data.emailList?.threadCount ?? 0;
            const apiAiLabels = data.emailList?.aiLabels;
            const listAiLabels = emailInList?.aiLabels;
            setEmailDetailSelected({
                ...data.emailList,
                threadCount: Math.max(listThreadCount, apiThreadCount) || apiThreadCount || 1,
                aiLabels:
                    Array.isArray(apiAiLabels) && apiAiLabels.length > 0
                        ? apiAiLabels
                        : listAiLabels,
            });

            // Scroll detail pane to top when opening / swiping to another email
            if (emailScrollRef.current) {
                emailScrollRef.current.scrollTop = 0;
            }

            const isRead = emailInList ? emailInList.isSeen : data.emailList.isSeen;
            const markAsReadDelay = settings?.markAsReadDelay ?? 0;
            // On <=992, show Mark as Unread when the open mail is (or will be) read.
            const willAutoMarkAsRead = !isRead && markAsReadDelay !== -1;
            const toolbarIsRead = isRead || willAutoMarkAsRead;

            setToolbarState({
                showBack: !isDesktop,
                showSelectAll: isDesktop,
                showRefresh: true,
                showDelete: true,
                showMarkAsRead: !isDesktop && !toolbarIsRead,
                showMarkAsUnread: !isDesktop && toolbarIsRead,
                showMove: true,
            });

            if (boxName && verifyBoxName(boxName, 'schedule') && verifyBoxName(boxName, 'draft')) {
                return;
            }

            if (!isRead) {
                const delay = markAsReadDelay;

                // Never
                if (delay === -1) {
                    return;
                }

                // Immediately
                if (delay === 0) {
                    markAsRead([messageId]);
                    return;
                }

                // Delayed mark as read
                markAsReadTimeoutRef.current = window.setTimeout(() => {
                    markAsRead([messageId]);
                    markAsReadTimeoutRef.current = null;
                }, delay * 1000);
            }

        } catch (error: any) {
            console.error('Failed to fetch email detail', error);
            if (error?.statusCode === 409) {
                showError(
                    error?.message ||
                    'This email is stored locally and is not available on the mail server.'
                );
            } else if (error?.message) {
                showError(error.message);
            }
        } finally {
            if (loaderTimeout !== null) {
                clearTimeout(loaderTimeout);
                loaderTimeout = null;
            } else {
                setIsEmailDetailLoading(false);
            }
        }
    }, [
        activeEmailMessageId,
        boxName,
        emails,
        isDesktop,
        isMailListOpen,
        markAsRead,
        openModal,
        setActiveEmailMessageId,
        setEmailDetailSelected,
        setIsMailListOpen,
        setToolbarState,
        settings?.markAsReadDelay,
    ]);

    const handleSwipeNavigate = useCallback((direction: SwipeDirection) => {
        if (!activeEmailMessageId || emails.length === 0 || swipeNavInFlightRef.current) return;

        const currentIndex = emails.findIndex((email) => email.messageId === activeEmailMessageId);
        if (currentIndex < 0) return;

        // Swipe left → next (down the list); swipe right → previous (up the list)
        const targetIndex = direction === 'left' ? currentIndex + 1 : currentIndex - 1;
        if (targetIndex < 0 || targetIndex >= emails.length) return;

        const target = emails[targetIndex];
        if (!target?.messageId) return;

        swipeNavInFlightRef.current = true;
        const openBox = resolveEmailOpenBoxName(target, currentActiveBox);
        void openEmailDetailHandler(
            openBox,
            target.uid,
            target.messageId,
            !!target.isSearchEmail || isSearchOrFilterMailList,
            (target as { _id?: string })._id,
        ).finally(() => {
            swipeNavInFlightRef.current = false;
        });
    }, [
        activeEmailMessageId,
        currentActiveBox,
        emails,
        isSearchOrFilterMailList,
        openEmailDetailHandler,
    ]);

    const swipeHandlers = useSwipeGesture({
        enabled: !isDesktop && !!activeEmailMessageId && !isDraftBox,
        onSwipe: handleSwipeNavigate,
    });

    const isSchedule = boxName?.toLocaleLowerCase().includes('schedule');
    // Scheduled items and local (DB-only) folders are not IMAP messages — no star there.
    const canStarRows = !isSchedule && !isLocalBoxName(boxName);
    const handleToggleStar = useCallback((messageId: string, starred: boolean) => {
        void setStarred([messageId], starred);
    }, [setStarred]);
    const handleToggleImportant = useCallback((messageId: string, important: boolean) => {
        void setImportant([messageId], important);
    }, [setImportant]);

    useEffect(() => {
        if (isSchedule && readUnreadFilter !== MAIL_ACTION.ALL) {
            setReadUnreadFilter(MAIL_ACTION.ALL);
        }
    }, [isSchedule, readUnreadFilter, setReadUnreadFilter]);
    // On mobile the detail panel is only mounted for an active email, so collapsing the
    // list without one would leave a blank screen.
    const isMailListCollapsed = !isMailListOpen && (isDesktop || !!activeEmailMessageId);
    const mailListStyleOpenViaSearch = isMailListCollapsed ? { width: '0px', 'min-width': '0px', 'border-right': '0px', overflow: 'hidden', opacity: '0' } : {};
    const mailDetailStyleOpenViaSearch = isMailListCollapsed ? { width: '100%' } : {};

    const noConversationSelected = (
        <div className="no-new-mail">
            <div className="d-block text-center">
                <h2 className="new-h2 mb-2">No Conversation Selected</h2>
            </div>
        </div>
    );

    useEffect(() => {
        if (emailDetailSelected && emailScrollRef.current) {
            emailScrollRef.current.scrollTop = 0;

            setTimeout(() => {
                if (emailScrollRef.current) {
                    emailScrollRef.current.scrollTop = 0;
                }
                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });
            }, 100);
        }
    }, [emailDetailSelected]);

    useEffect(() => {
        if (!isSearchOrFilterMailList || !activeEmailMessageId) return;

        const isInFilteredList = emails.some(email => email.messageId === activeEmailMessageId);
        if (!isInFilteredList) {
            setEmailDetailSelected(null);
            setActiveEmailMessageId(null);
            setToolbarState({
                showBack: false,
                showSelectAll: true,
                showRefresh: true,
                showDelete: false,
                showMarkAsRead: false,
                showMarkAsUnread: false,
                showMove: false,
            });

            if (!isDesktop) {
                setIsMailListOpen(true);
            }
        }
    }, [emails, isSearchOrFilterMailList, activeEmailMessageId, setEmailDetailSelected, setActiveEmailMessageId, setToolbarState, setIsMailListOpen, isDesktop]);

    const handleMailListFilter = async (action: string) => {
        if (readUnreadFilter === action) return;

        setReadUnreadFilter(action);
        setIsLoading(true);

        try {
            await fetchEmails(1, boxName, false, action);
            setTimeout(scrollMailListToTop, 0);
        } finally {
            setIsLoading(false);
        }
    };

    // Expand all groups when arrange mode or folder changes (not on infinite-scroll page bumps)
    useEffect(() => {
        resetCollapsedMailGroups();
    }, [arrangeBy, boxName, resetCollapsedMailGroups]);

    // Replace-style pagination: expand groups when the page changes
    useEffect(() => {
        if (arrangeBy) return;
        resetCollapsedMailGroups();
    }, [mailListPage, arrangeBy, resetCollapsedMailGroups]);

    const listHasGroups = useMemo(
        () => Boolean(arrangeBy) && emails.some((email: any) => email?.isGroupStart && email?.groupLabel),
        [arrangeBy, emails],
    );

    const visibleTravelEmails = useMemo(() => {
        return emails.filter((email: any) => {
            const groupKey = email.groupKey || email.groupLabel || '';
            if (!listHasGroups || !groupKey) return true;
            return !collapsedGroups.has(groupKey);
        });
    }, [collapsedGroups, emails, listHasGroups]);

    const visibleTravelEmailsRef = useRef(visibleTravelEmails);
    const emailListFocusIdRef = useRef(emailListKeyboardFocusId);
    const emailListKeyboardActiveRef = useRef(isEmailListKeyboardActive);
    const activeEmailMessageIdRef = useRef(activeEmailMessageId);
    const activeModalsRef = useRef(activeModals);
    const isAiChatOpenRef = useRef(isAiChatOpen);
    const isSearchRef = useRef(isSearchOrFilterMailList);
    const currentBoxRef = useRef(currentActiveBox);
    const openEmailDetailRef = useRef(openEmailDetailHandler);
    const isMailListOpenRef = useRef(isMailListOpen);
    const setIsMailListOpenRef = useRef(setIsMailListOpen);
    const returnToSidebarRef = useRef(returnKeyboardFocusToSidebar);
    const setEmailListKeyboardActiveRef = useRef(setIsEmailListKeyboardActive);
    const sidebarKeyboardFocusIdRef = useRef(sidebarKeyboardFocusId);
    const setSidebarKeyboardFocusIdRef = useRef(setSidebarKeyboardFocusId);

    sidebarKeyboardFocusIdRef.current = sidebarKeyboardFocusId;
    setSidebarKeyboardFocusIdRef.current = setSidebarKeyboardFocusId;
    visibleTravelEmailsRef.current = visibleTravelEmails;
    emailListFocusIdRef.current = emailListKeyboardFocusId;
    emailListKeyboardActiveRef.current = isEmailListKeyboardActive;
    activeEmailMessageIdRef.current = activeEmailMessageId;
    activeModalsRef.current = activeModals;
    isAiChatOpenRef.current = isAiChatOpen;
    isSearchRef.current = isSearchOrFilterMailList;
    currentBoxRef.current = currentActiveBox;
    openEmailDetailRef.current = openEmailDetailHandler;
    isMailListOpenRef.current = isMailListOpen;
    setIsMailListOpenRef.current = setIsMailListOpen;
    returnToSidebarRef.current = returnKeyboardFocusToSidebar;
    setEmailListKeyboardActiveRef.current = setIsEmailListKeyboardActive;

    // Leave mail-list browse when the mailbox/page changes.
    useEffect(() => {
        setEmailListKeyboardFocusId(null);
        setIsEmailListKeyboardActive(false);
        clearEmailDetailActionKeyboardFocus();
    }, [boxName, mailListPage, setEmailListKeyboardFocusId, setIsEmailListKeyboardActive]);

    useEffect(() => {
        clearEmailDetailActionKeyboardFocus();
    }, [activeEmailMessageId]);

    useEffect(() => {
        if (!emailListKeyboardFocusId) return;
        const stillVisible = visibleTravelEmails.some(
            (email: any) => (email.messageId || email._id) === emailListKeyboardFocusId
        );
        if (!stillVisible) setEmailListKeyboardFocusId(null);
    }, [emailListKeyboardFocusId, setEmailListKeyboardFocusId, visibleTravelEmails]);

    useEffect(() => {
        if (!emailListKeyboardFocusId) return;
        const timer = window.setTimeout(() => {
            const focused = document.querySelector<HTMLElement>(
                `#email-list .mail-message-list.is-keyboard-focus`
            );
            focused?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }, 0);
        return () => window.clearTimeout(timer);
    }, [emailListKeyboardFocusId]);

    useEffect(() => {
        const isTypingTarget = (target: EventTarget | null) => {
            if (!(target instanceof HTMLElement)) return false;
            if (target.isContentEditable) return true;
            return Boolean(
                target.closest(
                    'input, textarea, select, [contenteditable="true"], .ck-editor, .ck-content, .modal.show, [role="dialog"], .ai-chat-panel, .react-select__control, .react-select__menu'
                )
            );
        };

        const emailRowId = (email: any) => email?.messageId || email?._id || '';

        const openFocusedEmail = (messageId: string) => {
            const email = visibleTravelEmailsRef.current.find(
                (item: any) => emailRowId(item) === messageId
            );
            if (!email) return;
            const openBox = resolveEmailOpenBoxName(email, currentBoxRef.current);
            // Keep highlight / list ownership so PageUp/Down stay on this column.
            void openEmailDetailRef.current(
                openBox,
                email.uid,
                email.messageId,
                isSearchRef.current || !!email.isSearchEmail,
                email._id
            );
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (verifyBoxName(currentBoxRef.current, 'calendar')) return;
            if (
                event.target instanceof Element &&
                event.target.closest(
                    '.Calendar-main, #calendar, .fc, .calendar-mobile-header, #calendarViewDropdownSection, #calendarViewDropdownSectionMobile, .flatpickr-calendar'
                )
            ) {
                return;
            }

            const key = event.key;
            const code = event.code;
            const keyCode = (event as KeyboardEvent & { keyCode?: number }).keyCode;
            const isEnd =
                key === 'End' ||
                code === 'End' ||
                keyCode === 35 ||
                key === 'ArrowRight' ||
                key === 'Right' ||
                code === 'ArrowRight';
            const isHome =
                key === 'Home' ||
                code === 'Home' ||
                keyCode === 36 ||
                key === 'ArrowLeft' ||
                key === 'Left' ||
                code === 'ArrowLeft';
            const isPageDown = key === 'PageDown' || code === 'PageDown';
            const isPageUp = key === 'PageUp' || code === 'PageUp';
            const goNext =
                isEnd || isPageDown || key === 'ArrowDown' || key === 'Down';
            const goPrev = isPageUp || key === 'ArrowUp' || key === 'Up';
            const confirm = key === 'Enter';
            const cancel = key === 'Escape';

            if (!goNext && !goPrev && !confirm && !cancel && !isHome) return;
            // LeftPanel may have already moved sidebar → first row for this End/Right;
            // React flushes between window listeners, so handling it again would skip to row 2.
            if ((isEnd || isHome) && event.defaultPrevented) return;
            if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
            if (event.repeat && (confirm || cancel || isHome)) return;
            if (activeModalsRef.current.length > 0 || isAiChatOpenRef.current) return;

            const focusId = emailListFocusIdRef.current;
            const browsing =
                emailListKeyboardActiveRef.current || Boolean(focusId);
            const detailActionsActive = isEmailDetailActionKeyboardActive();
            const openMessageId = activeEmailMessageIdRef.current;
            // End/Right pressed while the sidebar owns the highlight → enter the mail list
            // first (never jump straight to the open email's action buttons).
            const fromSidebar =
                !detailActionsActive &&
                (Boolean(sidebarKeyboardFocusIdRef.current) || !browsing);

            // Home / Left: detail actions → mail list → sidebar.
            if (isHome) {
                if (detailActionsActive) {
                    event.preventDefault();
                    event.stopPropagation();
                    // Step back through the buttons first; only the first button leaves to the list.
                    if (focusPrevEmailDetailAction()) return;
                    clearEmailDetailActionKeyboardFocus();
                    const restoreId = openMessageId || focusId;
                    if (restoreId) {
                        emailListFocusIdRef.current = restoreId;
                        emailListKeyboardActiveRef.current = true;
                        setEmailListKeyboardActiveRef.current(true);
                        setEmailListKeyboardFocusId(restoreId);
                    }
                    return;
                }
                if (!browsing) return;
                event.preventDefault();
                event.stopPropagation();
                clearEmailDetailActionKeyboardFocus();
                emailListFocusIdRef.current = null;
                emailListKeyboardActiveRef.current = false;
                returnToSidebarRef.current();
                return;
            }

            // End/Right + open email → hover detail actions (before typing-target bail-out,
            // so it still works when DOM focus is left in search).
            if (isEnd && openMessageId && !fromSidebar) {
                const target = event.target;
                if (
                    target instanceof HTMLElement &&
                    target.closest('textarea, [contenteditable="true"], .ck-editor, .ck-content')
                ) {
                    return;
                }
                event.preventDefault();
                event.stopPropagation();

                const alreadyOnActions = isEmailDetailActionKeyboardActive();
                if (alreadyOnActions) {
                    focusNextEmailDetailAction();
                    return;
                }

                // Clear list hover via state — re-apply action hover AFTER React paints,
                // otherwise the remounted anchors lose the class immediately.
                const hadListFocus = Boolean(emailListFocusIdRef.current);
                emailListFocusIdRef.current = null;
                if (hadListFocus) setEmailListKeyboardFocusId(null);
                if (!emailListKeyboardActiveRef.current) {
                    emailListKeyboardActiveRef.current = true;
                    setEmailListKeyboardActiveRef.current(true);
                }

                // Thread: open the first (root) message so its Reply/Forward buttons are available.
                requestOpenFirstThreadEmailForKeyboard();

                const enterActions = (attempt: number) => {
                    if (ensureEmailDetailActionFocus()) return;
                    if (attempt >= 12) return;
                    window.setTimeout(() => enterActions(attempt + 1), 40);
                };
                // Wait a frame for root expand / thread replies to close before focusing.
                window.setTimeout(() => enterActions(0), 0);
                return;
            }

            if (isTypingTarget(event.target)) return;

            // Down / Up on an email's action buttons → next / previous email in the thread.
            // (PageDown / PageUp still move through the mail list.)
            const isArrowDown = key === 'ArrowDown' || key === 'Down';
            const isArrowUp = key === 'ArrowUp' || key === 'Up';
            if (detailActionsActive && (isArrowDown || isArrowUp)) {
                if (moveEmailDetailActionBar(isArrowDown ? 1 : -1)) {
                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }
            }

            if (cancel) {
                if (detailActionsActive) {
                    event.preventDefault();
                    event.stopPropagation();
                    clearEmailDetailActionKeyboardFocus();
                    return;
                }
                if (!browsing) return;
                event.preventDefault();
                event.stopPropagation();
                emailListFocusIdRef.current = null;
                emailListKeyboardActiveRef.current = false;
                setEmailListKeyboardFocusId(null);
                setEmailListKeyboardActiveRef.current(false);
                return;
            }

            if (confirm) {
                if (detailActionsActive) {
                    event.preventDefault();
                    event.stopPropagation();
                    activateFocusedEmailDetailAction();
                    return;
                }
                if (!focusId) return;
                event.preventDefault();
                event.stopPropagation();
                openFocusedEmail(focusId);
                return;
            }

            const list = visibleTravelEmailsRef.current;
            // Allow End as soon as rows exist, even if a spinner flag is still set.
            if (list.length === 0) return;

            // End enters the list. Arrows/Page only move after browse has started.
            if (
                !isEnd &&
                (isPageDown ||
                    isPageUp ||
                    key === 'ArrowDown' ||
                    key === 'ArrowUp' ||
                    key === 'Down' ||
                    key === 'Up') &&
                !browsing
            ) {
                return;
            }

            // Arrow/Page list travel clears detail-action hover.
            if (detailActionsActive && (goNext || goPrev) && !isEnd) {
                clearEmailDetailActionKeyboardFocus();
            }

            // From the sidebar, ignore any stale list highlight — start at the open email.
            let index = fromSidebar && isEnd
                ? -1
                : list.findIndex((email: any) => emailRowId(email) === focusId);
            if (index < 0 && activeEmailMessageIdRef.current) {
                index = list.findIndex(
                    (email: any) => emailRowId(email) === activeEmailMessageIdRef.current
                );
            }

            // First End from the mailbox: land on the first row (or the open email).
            let nextIndex: number;
            if (isEnd && fromSidebar) {
                nextIndex = index >= 0 ? index : 0;
            } else if (goNext) {
                nextIndex = index < 0 ? 0 : Math.min(index + 1, list.length - 1);
            } else {
                nextIndex = index < 0 ? 0 : Math.max(index - 1, 0);
            }

            const next = list[nextIndex];
            const nextId = emailRowId(next);
            if (!nextId) return;

            event.preventDefault();
            event.stopPropagation();
            clearEmailDetailActionKeyboardFocus();
            if (isEnd && fromSidebar && sidebarKeyboardFocusIdRef.current) {
                sidebarKeyboardFocusIdRef.current = null;
                setSidebarKeyboardFocusIdRef.current(null);
            }
            if (!isMailListOpenRef.current) {
                setIsMailListOpenRef.current(true);
            }
            emailListFocusIdRef.current = nextId;
            emailListKeyboardActiveRef.current = true;
            setEmailListKeyboardActiveRef.current(true);
            setEmailListKeyboardFocusId(nextId);
        };

        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [setEmailListKeyboardFocusId]);

    return (
        <>
            {/* START:: Mail received box */}
            <div className={`mail-message-box ${isSchedule ? 'schedule-message-box' : ''}`} id="mailMessageBoxSection" style={mailListStyleOpenViaSearch}>
                {!isSearchOrFilterMailList && !isSchedule && (
                    <div className="mail-list-filter">
                        <button
                            type="button"
                            className={`mail-list-filter__segment ${readUnreadFilter === MAIL_ACTION.ALL ? 'mail-list-filter__segment--active' : ''}`}
                            onClick={() => handleMailListFilter(MAIL_ACTION.ALL)}
                        >
                            All
                        </button>
                        <button
                            type="button"
                            className={`mail-list-filter__segment ${readUnreadFilter === MAIL_ACTION.UNREAD ? 'mail-list-filter__segment--active' : ''}`}
                            onClick={() => handleMailListFilter(MAIL_ACTION.UNREAD)}
                        >
                            Unread
                        </button>
                    </div>
                )}
                <div className="mail-received-table-news">
                    {emails.length === 0 && !isLoading && !isSidebarLoading ? (
                        <NoEmailList />
                    ) : (
                        <SimpleBar
                            ref={simpleBarRef}
                            style={{ paddingLeft: '1px', marginLeft: '-1px' }}
                            autoHide={false}
                            forceVisible="y"
                            className="mailReceivedTableNewsSimpleBar"
                        >
                            <table className="table" id="email-list-table">
                                <tbody id="email-list">
                                    {isLoading || isSidebarLoading ? (
                                        <EmailSkeletonLoader count={10} />
                                    ) :
                                        emails.length > 0 ? (
                                            <>
                                                {emails.map((email: any, index: number) => {
                                                    const isRead = email.isSeen;
                                                    const isSelected = selectedEmails.has(email.messageId);
                                                    const rowKey = email._id ?? email.messageId;
                                                    const groupKey = email.groupKey || email.groupLabel || '';
                                                    const isGroupCollapsed =
                                                        listHasGroups &&
                                                        Boolean(groupKey) &&
                                                        collapsedGroups.has(groupKey);

                                                    return (
                                                        <Fragment key={rowKey}>
                                                            {email.isGroupStart && email.groupLabel && (
                                                                <MailListGroupHeader
                                                                    label={email.groupLabel}
                                                                    groupKey={groupKey || email.groupLabel}
                                                                    expanded={!collapsedGroups.has(groupKey || email.groupLabel)}
                                                                    onToggle={toggleMailGroup}
                                                                />
                                                            )}
                                                            {!isGroupCollapsed && (
                                                                <EmailRow
                                                                    email={email}
                                                                    isRead={isRead}
                                                                    isSelected={isSelected}
                                                                    isSearch={isSearchOrFilterMailList || !!email.isSearchEmail}
                                                                    index={index}
                                                                    emails={emails as any}
                                                                    onOpenEmail={(uid: number, messageId: string, isSearch: boolean, mongoId?: string) => {
                                                                        const openBox = resolveEmailOpenBoxName(email, currentActiveBox);
                                                                        void openEmailDetailHandler(openBox, uid, messageId, isSearch, mongoId);
                                                                    }}
                                                                    onMarkReadUnread={markAsReadUnreadEmailHandler}
                                                                    onDelete={setupDeleteConfirmation}
                                                                    isActive={email.messageId === activeEmailMessageId}
                                                                    isKeyboardFocus={(email.messageId || email._id) === emailListKeyboardFocusId}
                                                                    boxName={''}
                                                                    onToggleSelection={() => undefined}
                                                                    onToggleStar={canStarRows && !email.isLocalOnly ? handleToggleStar : undefined}
                                                                    onToggleImportant={canStarRows && !email.isLocalOnly ? handleToggleImportant : undefined}
                                                                />
                                                            )}
                                                        </Fragment>
                                                    );
                                                })}
                                                {arrangeBy && isLoadingMoreEmails && (
                                                    <EmailSkeletonLoader count={2} />
                                                )}
                                            </>
                                        ) : (
                                            <NoEmailList />
                                        )}
                                </tbody>
                            </table>
                        </SimpleBar>
                    )}
                </div>
            </div>
            {/* END:: Mail received box */}

            {/* START:: Application Form */}
            {(isDesktop || !!activeEmailMessageId) && (
                <div
                    id="emailDetailSection"
                    className="mail-details-box"
                    style={mailDetailStyleOpenViaSearch}
                    ref={emailScrollRef}
                    onTouchStart={swipeHandlers.onTouchStart}
                    onTouchEnd={swipeHandlers.onTouchEnd}
                    onTouchCancel={swipeHandlers.onTouchCancel}
                >
                    {!isDraftBox && activeEmailMessageId && isEmailDetailLoading ? (
                        <EmailDetailSkeletonLoader />
                    ) : !isDraftBox && activeEmailMessageId && emailDetailSelected ? (
                        <Suspense fallback={null}>
                            <EmailDetail email={emailDetailSelected} />
                        </Suspense>
                    ) : (
                        noConversationSelected
                    )}
                </div>
            )}
        </>
    )
}

export default MailBoxPage;
