import Select2Wrapper from "@components/ui/form/Select2Wrapper";
import InteractiveIcon from "@components/ui/InteractiveIcon";
import { showError, showSuccess } from "@components/ui/toast/toastNotification";
import { useFlatpickrMonthDropdown } from "@components/ui/useFlatpickrMonthDropdown";
import { ATTACHMENT_SIZE_OPTIONS, attachmentSizeLabelToApiType } from "@constants/attachmentSizeOptions";
import { useCalendar, type CalendarView } from "@context/CalendarContext";
import { useScreen } from "@context/ScreenContext";
import { useProfile } from "@context/userContext";
import { AUTH_STORAGE_KEYS } from "@features/login/Login";
import { useDebounce } from "@hooks/useDebounce";
import { useProfileAccountSwipe } from "@hooks/useProfileAccountSwipe";
import { useFilterEmailForm } from "@hooks/useFilterEmailForm";
import { useShortcutAction } from "@hooks/useShortcutAction";
import adminPanelIconHover from "@images/admin-panel-icon-hover.svg";
import adminPanelIcon from "@images/admin-panel-icon.svg";
import backBtnIconHover from "@images/back-btn-icon-hover.svg";
import backBtnIcon from "@images/back-btn-icon.svg";
import btnCloseIconHover from "@images/btn-close-icon-hover.svg";
import btnCloseIcon from "@images/btn-close-icon.svg";
import changePasswordIconHover from "@images/change-password-icon-hover.svg";
import changePasswordIcon from "@images/change-password-icon.svg";
import changePasswordNewIconHover from "@images/change-password-new-icon-hover.svg";
import changePasswordNewIcon from "@images/change-password-new-icon.svg";
import closeIconHover from '@images/close-icon-hover.svg';
import closeIcon from '@images/close-icon.svg';
import dateIcon from "@images/date-icon-16.svg";
import enlivenLogo from "@images/enliven-logo.svg";
import functionIconHover from "@images/function-icon-hover.svg";
import functionIcon from "@images/function-icon.svg";
import aiLabelsIcon from "@images/ai-labels-icon.svg";
import { default as logoutIcon, default as logoutIconHover } from "@images/logout-icon.svg";
import searchIconHover from "@images/search-icon-hover.svg";
import searchIcon from "@images/search-icon.svg";
import sidebaropenIcon from "@images/side-bar-open-icon.svg"
import sidebaropenHoverIcon from "@images/side-bar-open-hover-icon.svg"
import sidebarcloseIcon from "@images/side-bar-close-icon.svg"
import sidebarcloseHoverIcon from "@images/side-bar-close-hover-icon.svg"
import { filterEmailAndCreateRuleService, getSingleEmailService, searchAndFilterEmailService } from "@services/email/emailService";
import { getUserDetail } from "@services/user/userService";
import { logoutUser } from "@services/login/loginService";
import { getSocket, disconnectSocket } from "@services/socket/socket";
import { formatDate, TimeFormat } from "@utils/dateUtil";
import { verifyBoxName } from "@utils/emailUtil";
import { areFilterFormsEqual, buildSearchFilterPayload } from "@utils/filterUtil";
import { buildDisplaySearchQuery, omitFilterCoveredFreeText, promoteSearchQueryToFilterForm, resolveSearchFromQuery } from "@utils/searchQueryUtil";
import AccountSwitcher from "@components/ui/AccountSwitcher/AccountSwitcher";
import WorkspaceSwitcher from "@components/ui/WorkspaceSwitcher/WorkspaceSwitcher";
import SearchFadeLoader from "@components/ui/SearchFadeLoader";
import { useAuth } from "@context/AuthContext";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dropdown } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import { useNavigate } from "react-router-dom";
import { useContacts, useMailData, useMailUI } from '../../../context/index';
import { clearAccountSession } from "@context/AccountContext";
import type { CreateRuleFormValues } from "./createRuleForm/CreateRuleForm.schema";
import type { FilterEmailFormValues } from "./filterEmailForm.schema";
const Flatpickr = lazy(() => import('react-flatpickr'));
const SearchEmailRow = lazy(() => import("./SearchEmailRow"));
const CalendarHeader = lazy(() => import("@components/ui/calendar/calendarHeader/CalendarHeader"));
const CreateRuleForm = lazy(() => import("@components/layout/header/createRuleForm/CreateRuleForm"));

const CalendarHeaderFallback = ({ isDesktop, title }: { isDesktop: boolean; title: string }) => {
    if (!isDesktop) {
        return (
            <div className="calendar-mobile-header">
                <div className="calendar-mobile-header__top">
                    <div className="d-flex">
                        <div id="calendar-title" className="fc-toolbar-title calendar-mobile-header__title">
                            {title}
                        </div>
                    </div>
                    <div className="calendar-mobile-header__top-actions">
                        <div className="calendar-mobile-header__profile-spacer" aria-hidden="true" />
                    </div>
                </div>
                <div className="calendar-mobile-header__controls">
                    <button id="btnToday" className="btn-new fc-today-button" type="button">Today</button>
                    <div className="calendar-mobile-header__nav">
                        <button id="btnPrev" className="fc-icon-chevron-left btn-new" type="button" />
                        <button id="btnNext" className="fc-icon-chevron-right btn-new" type="button" />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="d-flex align-items-center">
                <div className="btn-group">
                    <button id="btnToday" className="btn-new fc-today-button me-3" type="button">Today</button>
                    <div className="d-flex align-items-center me-3">
                        <button id="btnPrev" className="fc-icon-chevron-left btn-new" type="button" />
                        <button id="btnNext" className="fc-icon-chevron-right btn-new" type="button" />
                    </div>
                    <div id="calendar-title" className="fc-toolbar-title">{title}</div>
                </div>
            </div>
            <div className="d-flex align-items-center justify-content-between w-100" />
        </>
    );
};

const Header = () => {
    const navigate = useNavigate();
    const { profileName, profileEmail, profileInitial } = useProfile();
    const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
    const [isCreateRuleModalOpen, setIsCreateRuleModalOpen] = useState(false);
    const [searchText, setSearchText] = useState("");
    const debouncedSearchText = useDebounce(searchText, 1000);
    // const { openModal, closeModal, activeModals, setToolbarState, setIsMailListOpen, isSidebarExpandedMobile, setIsSidebarExpandedMobile, setActiveBoxId, isSidebarOpen  } = useMailUI();
    const {
        openModal,
        closeModal,
        activeModals,
        setToolbarState,
        setIsMailListOpen,
        isSidebarOpen,
        setIsSidebarOpen,
        isSidebarExpandedMobile,
        setIsSidebarExpandedMobile,
        setActiveBoxId,
        setIsFilterPanelOpen,
        isAiChatOpen,
        setIsAiChatOpen,
    } = useMailUI();
    const { setAllSearchResult, setEmails, setPagination,
        setSearchTerm, setFilterForm, setTotalEmailBadge,
        setBoxTitle, filterForm, boxName, boxTitle, searchTerm, allSearchResult,
        setEmailDetailSelected, setActiveEmailMessageId,
        headerSearchResults: searchResults, setHeaderSearchResults: setSearchResults,
        clearMailSearch, mailSearchResetKey, sidebarState } = useMailData();
    const { contacts, fetchContacts, resetContactSuggestions, searchContacts, loadMoreContacts, hasMoreContacts, isLoadingContacts, isLoadingMoreContacts } = useContacts();
    const { calendarView, setCalendarView, changeView, calendarTitle } = useCalendar();
    const [noResult, setNoResult] = useState(false);
    const [isDropdownSearchLoading, setIsDropdownSearchLoading] = useState(false);
    const [isFullSearchLoading, setIsFullSearchLoading] = useState(false);
    const [isSearchResultDropdownOpen, setIsSearchResultDropdownOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [profileNestedOverlayOpen, setProfileNestedOverlayOpen] = useState(false);
    const profileNestedOverlayOpenRef = useRef(false);
    const nestedOverlayCloseTimerRef = useRef<number | null>(null);

    const handleProfileNestedOverlayChange = useCallback((open: boolean) => {
        if (nestedOverlayCloseTimerRef.current != null) {
            window.clearTimeout(nestedOverlayCloseTimerRef.current);
            nestedOverlayCloseTimerRef.current = null;
        }

        if (open) {
            profileNestedOverlayOpenRef.current = true;
            setProfileNestedOverlayOpen(true);
            return;
        }

        // Keep root-close blocked through the same outside-click that dismissed the
        // nested Add Account modal / more-menu (mousedown close → click root-close).
        nestedOverlayCloseTimerRef.current = window.setTimeout(() => {
            profileNestedOverlayOpenRef.current = false;
            setProfileNestedOverlayOpen(false);
            nestedOverlayCloseTimerRef.current = null;
        }, 0);
    }, []);
    const [isResponsiveSearch, setIsResponsiveSearch] = useState(false);
    const { isDesktop, isMobile, isMobilebig } = useScreen();
    const {
        hasMultipleAccounts,
        isSwitchingAccount: isSwipeSwitchingAccount,
        dragOffset,
        isSettling,
        displayInitials,
        prevInitials,
        nextInitials,
        wasSwipeGesture,
        handlers: accountSwipeHandlers,
    } = useProfileAccountSwipe({ enabled: !isDesktop });
    const avatarInitials = displayInitials || profileInitial;
    const prevDebouncedSearchRef = useRef(debouncedSearchText);
    const allowSearchDropdownRef = useRef(true);

    useEffect(() => {
        fetchContacts();
    }, []);

    useEffect(() => {
        setIsFilterPanelOpen(isFilterDropdownOpen || isCreateRuleModalOpen);
    }, [isFilterDropdownOpen, isCreateRuleModalOpen]);

    // Reset filter panel scroll so reopening always starts at the top
    useEffect(() => {
        if (!isFilterDropdownOpen) return;
        const filterBody = document.querySelector('#filterEmailFormSection .filter-body');
        if (filterBody instanceof HTMLElement) {
            filterBody.scrollTop = 0;
        }
    }, [isFilterDropdownOpen]);

    useEffect(() => () => setIsFilterPanelOpen(false), []);

    const handleLogout = async () => {
        try {
            const socket = await getSocket();
            await logoutUser(socket.id ?? null);
        } catch {
            // proceed with logout even if API fails
        } finally {
            disconnectSocket();
            AUTH_STORAGE_KEYS.forEach((key) => {
                localStorage.removeItem(key);
                sessionStorage.removeItem(key);
            });
            // Clear org workspace keys
            localStorage.removeItem('ms_org_slug');
            localStorage.removeItem('ms_onboarding_required');
            localStorage.removeItem('ms_org_name');
            clearAccountSession();
            navigate('/login');
        }
    }

    const {
        control,
        handleSubmit,
        getValues,
        reset,
    } = useFilterEmailForm();

    const isExecutingFullSearchRef = useRef(false);
    const syncFilterFormFromQuery = useCallback((query: string, promoteFreeText = false) => {
        const trimmed = query.trim();

        if (!trimmed) {
            if (filterForm) {
                setFilterForm(null);
            }
            reset({
                from: [],
                to: [],
                subject: '',
                hasWord: '',
                doesNotHave: '',
                attachmentSize: undefined,
                dateRange: [],
                boxName: '',
            });
            return;
        }

        // Promoting on each keystroke stores the first character in hasWord, then
        // strips it from the rest of the query ("raj v" → hasWord "r", searchTerm "aj v").
        // Free text moves into Has the words only when the filter panel opens.
        const { filterForm: resolvedFilter, searchTerm: resolvedSearchTerm } = (
            promoteFreeText ? promoteSearchQueryToFilterForm : resolveSearchFromQuery
        )(trimmed, filterForm);

        if (resolvedSearchTerm !== searchTerm) {
            setSearchTerm(resolvedSearchTerm);
        }

        if (!areFilterFormsEqual(filterForm, resolvedFilter)) {
            setFilterForm(resolvedFilter);
            reset({
                from: resolvedFilter?.from ?? [],
                to: resolvedFilter?.to ?? [],
                subject: resolvedFilter?.subject ?? '',
                hasWord: resolvedFilter?.hasWord ?? '',
                doesNotHave: resolvedFilter?.doesNotHave ?? '',
                attachmentSize: resolvedFilter?.attachmentSize,
                dateRange: resolvedFilter?.dateRange ?? [],
                boxName: resolvedFilter?.boxName ?? '',
            });
        }
    }, [filterForm, reset, searchTerm, setFilterForm, setSearchTerm]);

    // SEARCH EFFECT (debounced) — only restore mailbox when user clears a non-empty search string
    useEffect(() => {
        const trimmedSearchText = searchText.trim();
        const previousSearch = prevDebouncedSearchRef.current.trim();
        const currentSearch = debouncedSearchText.trim();
        prevDebouncedSearchRef.current = debouncedSearchText;

        if (isExecutingFullSearchRef.current) {
            setIsDropdownSearchLoading(false);
            return;
        }

        // Ignore stale debounced value while input is already cleared (e.g. first click on remove icon)
        if (!trimmedSearchText && currentSearch) {
            return;
        }

        if (!currentSearch) {
            // Debounce can lag behind — don't clear if user already started a new query
            if (trimmedSearchText) {
                return;
            }

            setIsDropdownSearchLoading(false);
            setSearchResults([]);
            setNoResult(false);

            if (previousSearch) {
                if (filterForm) {
                    void clearMailSearch({ preserveFilter: true });
                } else if (allSearchResult || searchTerm || boxTitle === 'Search Results') {
                    void clearMailSearch();
                }
            }
            return;
        }

        const { filterForm: resolvedFilter, searchTerm: resolvedSearchTerm } = resolveSearchFromQuery(
            currentSearch,
            filterForm,
        );

        const controller = new AbortController();
        let cancelled = false;
        setIsDropdownSearchLoading(true);

        const searchEmails = async () => {
            try {
                if (resolvedSearchTerm !== searchTerm) {
                    setSearchTerm(resolvedSearchTerm);
                }

                const response = await searchAndFilterEmailService(
                    buildSearchFilterPayload({
                        searchText: resolvedSearchTerm,
                        filterForm: resolvedFilter,
                        limit: 5,
                    })
                );

                if (cancelled) return;

                if (response?.statusCode === 200) {
                    if (allowSearchDropdownRef.current) {
                        setIsSearchResultDropdownOpen(true);
                    }
                    if (response.data.emailList.length === 0) {
                        setNoResult(true);
                        setSearchResults([]);
                    }
                    else {
                        setNoResult(false);
                        setSearchResults(response.data.emailList || []);
                    }
                }
            } 
            catch (err: any) {
                if (err.name !== "AbortError") {
                    console.error("Search failed:", err);
                }
            } finally {
                if (!cancelled) {
                    setIsDropdownSearchLoading(false);
                }
            }
        };

        searchEmails();

        return () => {
            cancelled = true;
            controller.abort();
        };
        // }, [debouncedSearchText, searchText, allSearchResult, boxTitle, clearMailSearch, filterForm, setSearchTerm]);
    }, [debouncedSearchText]);

    const toggleSidebarHandler = () => {
        if (isMobile) {
            setIsSidebarExpandedMobile(!isSidebarExpandedMobile);
        } else {
            setIsSidebarOpen(!isSidebarOpen);
        }
    };

    // On mobile the results list is hidden whenever a detail view is open, so searching
    // while reading an email would otherwise leave both panels collapsed.
    const revealSearchResultsView = () => {
        setIsResponsiveSearch(false);
        if (isDesktop) return;

        setIsMailListOpen(true);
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
    };

    const onSubmit = async (data: FilterEmailFormValues) => {
        // Parse free text from the search bar; submitted form `data` owns filter fields.
        // Do not pass active filterForm here — that kept the plain email as free text after
        // it was already promoted into From, producing: email from:(email).
        const { searchTerm: parsedSearchTerm } = resolveSearchFromQuery(searchText);
        const existingSearchTerm = omitFilterCoveredFreeText(parsedSearchTerm, data);

        setAllSearchResult(true);
        setSearchTerm(existingSearchTerm);
        setFilterForm(data);

        const displayQuery = buildDisplaySearchQuery(data, existingSearchTerm);

        isExecutingFullSearchRef.current = true;
        setIsFullSearchLoading(true);
        setIsDropdownSearchLoading(false);
        allowSearchDropdownRef.current = false;
        setIsSearchResultDropdownOpen(false);
        setSearchText(displayQuery);
        prevDebouncedSearchRef.current = displayQuery;

        const payload = buildSearchFilterPayload({
            filterForm: data,
            searchText: existingSearchTerm,
            limit: 25,
            direction: 'next',
            vPage: 1,
        });

        try {
            const response = await searchAndFilterEmailService(payload);
            if (response?.statusCode === 200) {
                setIsFilterDropdownOpen(false);
                setIsSearchResultDropdownOpen(false);
                setSearchResults([]);
                setNoResult(false);
                setEmails(response.data.emailList);
                setPagination(response.data.pagination);
                setTotalEmailBadge(response.data.pagination.totalEmails);
                setBoxTitle("Search Results");
                revealSearchResultsView();
            }
        } catch (err) {
            console.error('Filter failed:', err);
        } finally {
            isExecutingFullSearchRef.current = false;
            setIsFullSearchLoading(false);
        }
    };

    const handleOnSubmitForCreateRule = async (data: CreateRuleFormValues) => {
        const currentFormValues = getValues();
        const hasForwardRecipients = data.forwardEmails.length > 0;
        const actions: CreateRuleFormValues = {
            ...data,
            // Only send forwardIt when there is at least one recipient
            forwardIt: data.forwardIt && hasForwardRecipients,
            forwardEmails: hasForwardRecipients ? data.forwardEmails : [],
        };
        const payload: any = {
            ...currentFormValues,
            createRule: true,
            actions,
        }

        let dateRangeStr: string | undefined = undefined;

        if (payload.dateRange && Array.isArray(payload.dateRange)) {
            // Local calendar dates only — toISOString() shifts back one day in IST
            const dates = (payload.dateRange as unknown[])
                .filter((d): d is Date => d instanceof Date)
                .map((d: Date) => formatDate(d, TimeFormat.YYYYMMDD) as string)
                .filter(Boolean);

            if (dates.length === 1) {
                dateRangeStr = dates[0];
            }
            else if (dates.length > 1) {
                dateRangeStr = `${dates[0]} to ${dates[1]}`;
            }
        }

        payload.dateRange = dateRangeStr;

        if (payload.attachmentSize) {
            payload.attachmentSizeType = attachmentSizeLabelToApiType(payload.attachmentSize);
            delete payload.attachmentSize;
        }

        // Search-in is a search scope only — not a create-rule condition
        delete payload.boxName;

        const response = await filterEmailAndCreateRuleService(payload);

        // Close on success even when no emails matched the filter (emailList can be [])
        if (Array.isArray(response?.emailList)) {
            showSuccess('Rule created successfully');
            setIsCreateRuleModalOpen(false);
            reset();
            setIsFilterDropdownOpen(false);
        } else {
            showError(response?.message || 'Failed to create filter rule');
        }
    };

    const handleCreateRuleModal = () => {
        const currentFormValues = getValues(); // This gets all form values from react-hook-form

        if (!currentFormValues || Object.keys(currentFormValues).length === 0) {
            showError('Please set at least one filter condition before creating a rule');
            return;
        }

        const isAnyFilterFilled = Object.values(currentFormValues).some(value => {
            if (Array.isArray(value)) {
                return value.length > 0;
            }
            // Check if value is a string and not empty
            if (typeof value === 'string') {
                return value.trim() !== '';
            }
            // For boolean values, check if they are true
            if (typeof value === 'boolean') {
                return value === true;
            }
            return false;
        });

        if (!isAnyFilterFilled) {
            showError('Please set at least one filter condition before creating a rule');
            return;
        }
        // Swap filter panel for create-rule panel (sibling menus; keep create-rule visible)
        setIsSearchResultDropdownOpen(false);
        setIsFilterDropdownOpen(false);
        setIsCreateRuleModalOpen(true);
    };

    const handleCreateRuleModalReset = () => {
        setIsCreateRuleModalOpen(false);
        setIsFilterDropdownOpen(true);
    };

    const executeSearchFromQuery = async () => {
        const trimmed = searchText.trim();

        if (!trimmed) {
            void clearMailSearch();
            return;
        }

        const { filterForm: resolvedFilter, searchTerm: resolvedSearchTerm } = resolveSearchFromQuery(trimmed, filterForm);

        isExecutingFullSearchRef.current = true;
        setIsFullSearchLoading(true);
        setIsDropdownSearchLoading(false);
        setAllSearchResult(true);
        syncFilterFormFromQuery(trimmed);
        setSearchText(trimmed);
        prevDebouncedSearchRef.current = trimmed;
        allowSearchDropdownRef.current = false;
        setIsSearchResultDropdownOpen(false);
        setIsFilterDropdownOpen(false);

        if (boxName.toLocaleLowerCase().includes('schedule')) {
            navigate('/mail/INBOX');
        }

        try {
            const response = await searchAndFilterEmailService(
                buildSearchFilterPayload({
                    searchText: resolvedSearchTerm,
                    filterForm: resolvedFilter,
                    limit: 25,
                    direction: 'next',
                    vPage: 1,
                })
            );

            if (response?.statusCode === 200) {
                setEmails(response.data.emailList);
                setPagination(response.data.pagination);
                setSearchResults([]);
                setNoResult(false);
                setTotalEmailBadge(response.data.pagination.totalEmails);
                setBoxTitle("Search Results");
                revealSearchResultsView();
                // setBoxTitle(
                //     resolvedFilter && getAppliedFilterCount(resolvedFilter) > 0
                //         ? 'Filtered Results'
                //         : 'Search Results'
                // );
            }
        } catch (err) {
            console.error('Search failed:', err);
        } finally {
            isExecutingFullSearchRef.current = false;
            setIsFullSearchLoading(false);
        }
    };

    const showAllSearchResult = async () => {
        await executeSearchFromQuery();
    };

    const openEmailDetailHandler = async (
        currentActiveBox: string,
        uid: number,
        messageId: string,
        isSearch: boolean,
        mongoId?: string
    ) => {
        try {
            if (isSearch) {
                allowSearchDropdownRef.current = false;
                setIsSearchResultDropdownOpen(false);
                await showAllSearchResult();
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

            if (isSearch) {
                data.emailList.isSearchEmail = true;
                setSearchTerm(searchText);
            }

            if (!isDesktop) {
                setIsMailListOpen(false);
            }

            const apiAiLabels = data.emailList?.aiLabels;
            const listAiLabels = searchResults.find((e) => e.messageId === messageId)?.aiLabels;
            setEmailDetailSelected({
                ...data.emailList,
                aiLabels:
                    Array.isArray(apiAiLabels) && apiAiLabels.length > 0
                        ? apiAiLabels
                        : listAiLabels,
            });
            setActiveEmailMessageId(messageId);
            setActiveBoxId('');

            const isRead = !!data.emailList.isSeen;
            setToolbarState({
                showBack: !isDesktop,
                showSelectAll: isDesktop,
                showRefresh: true,
                showDelete: true,
                showMarkAsRead: !isDesktop && !isRead,
                showMarkAsUnread: !isDesktop && isRead,
                showMove: true,
            });
            setIsSearchResultDropdownOpen(false);
        } catch (error) {
            console.error('Failed to fetch email detail', error);
        }
    };

    const handleReset = () => {
        reset({
            from: [],
            to: [],
            subject: '',
            hasWord: '',
            doesNotHave: '',
            attachmentSize: undefined,
            dateRange: [],
            boxName: '',
        });
        setIsFilterDropdownOpen(false);
        setIsSearchResultDropdownOpen(false);
        void clearMailSearch();
    };

    const searchInFolderOptions = useMemo(() => {
        const defaultFolders = (sidebarState.boxes || [])
            .filter((box: any) =>
                !verifyBoxName(box.value, 'draft') &&
                !verifyBoxName(box.value, 'scheduled') &&
                !verifyBoxName(box.value, 'calendar') &&
                !verifyBoxName(box.value, 'settings') &&
                !verifyBoxName(box.value, 'contact')
            )
            .map((box: any) => ({
                label: box.key || box.value,
                value: typeof box.value === 'object' ? box.value?.value : box.value,
            }));

        const customFolders = (sidebarState.customBoxes || []).map((box: any) => ({
            label: box.key ?? box.value?.name ?? box.value,
            value: typeof box.value === 'object' ? (box.value?.value ?? box.value) : box.value,
        }));

        const localFolders = (sidebarState.localFolders || []).map((folder: any) => ({
            label: folder.displayName || folder.key,
            value: folder.value || folder.key,
        }));

        return [
            { label: 'All mailboxes', value: '' },
            ...defaultFolders,
            ...customFolders,
            ...localFolders,
        ];
    }, [sidebarState.boxes, sidebarState.customBoxes, sidebarState.localFolders]);

    const openChangeImapSmtpPasswordModal = async () => {
        const response = await getUserDetail(profileEmail);
        if (response?.statusCode === 200) {
            const userData = {
                imapPassword: response.data.imapPassword,
                imapServer: response.data.imapHost,
                imapPort: response.data.imapPort,
                imapSecurityType: response.data.imapSecureType,
                smtpPassword: response.data.smtpPassword,
                smtpServer: response.data.smtpHost,
                smtpPort: response.data.smtpPort,
                smtpSecurityType: response.data.smtpSecureType,
                smtpHost: response.data.smtpHost
            }
            const changePasswordModal = activeModals.find((modal) => modal.type === 'changePassword');
            if (changePasswordModal) {
                closeModal(changePasswordModal.id);
            }
            openModal('changeImapSmtpPassword', userData)
        }
    }

    const openChangePasswordModal = () => {
        openModal('changePassword')
    }

    const { totalEmailBadge, readUnreadFilter, userPermissions } = useMailData();
    const { isOrgAdmin, isOrgWorkspace, orgName } = useAuth();

    const toggleFilterDropdown = () => {
        if (isCreateRuleModalOpen) {
            setIsCreateRuleModalOpen(false);
            setIsFilterDropdownOpen(false);
            return;
        }

        if (isFilterDropdownOpen) {
            setIsFilterDropdownOpen(false);
            return;
        }

        syncFilterFormFromQuery(searchText, true);
        setIsFilterDropdownOpen(true);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Element;
            const headerComponent = target.closest('.mail-details-header');
            // Portaled overlays — don't treat as outside the open filter panels
            const isPortaledOverlay = !!(
                target.closest('.flatpickr-calendar') ||
                target.closest('.react-select__menu') ||
                target.closest('.react-select__menu-portal') ||
                target.closest('.modal') ||
                target.closest('.modal-backdrop') ||
                target.closest('#modal-root')
            );

            if (isPortaledOverlay) return;

            const filterDropdown = document.getElementById('filterEmailFormSection');
            const isInsideFilterDropdown = !!filterDropdown && filterDropdown.contains(target);
            const filterToggleBtn = target.closest('.t-filter-btn, .search-d-Btn-cm');

            const createRuleDropdown = document.getElementById('createRuleFormSection');
            const isInsideCreateRuleDropdown = !!createRuleDropdown && createRuleDropdown.contains(target);

            const searchDropdown = document.getElementById('searchEmailDropdown1');
            const isInsideSearchDropdown = !!searchDropdown && searchDropdown.contains(target);

            if (isCreateRuleModalOpen && !isInsideCreateRuleDropdown && !filterToggleBtn) {
                setIsCreateRuleModalOpen(false);
            }

            if (isFilterDropdownOpen && !isInsideFilterDropdown && !filterToggleBtn) {
                setIsFilterDropdownOpen(false);
            }

            if (isSearchResultDropdownOpen && !isInsideSearchDropdown && !headerComponent) {
                setIsSearchResultDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isFilterDropdownOpen, isSearchResultDropdownOpen, isCreateRuleModalOpen]);

    // Clear header search UI when search is reset (e.g. switching mailbox tabs).
    useEffect(() => {
        if (mailSearchResetKey === 0) return;

        setSearchResults([]);
        setIsSearchResultDropdownOpen(false);
        setNoResult(false);
        setIsDropdownSearchLoading(false);
        setIsFullSearchLoading(false);
        isExecutingFullSearchRef.current = false;

        if (filterForm) {
            const displayQuery = buildDisplaySearchQuery(filterForm, searchTerm);
            setSearchText(displayQuery);
            prevDebouncedSearchRef.current = displayQuery;
        }
        else {
            setSearchText("");
            reset({
                from: [],
                to: [],
                subject: '',
                hasWord: '',
                doesNotHave: '',
                attachmentSize: undefined,
                dateRange: [],
                boxName: '',
            });
        }
    }, [mailSearchResetKey]);

    const resetSearch = () => {
        allowSearchDropdownRef.current = false;
        prevDebouncedSearchRef.current = '';
        setIsDropdownSearchLoading(false);
        setIsFullSearchLoading(false);
        isExecutingFullSearchRef.current = false;
        reset({
            from: [],
            to: [],
            subject: '',
            hasWord: '',
            doesNotHave: '',
            attachmentSize: undefined,
            dateRange: [],
            boxName: '',
        });
        void clearMailSearch();
    }

    const closeProfileModalMobile = () => {
        setIsProfileOpen(false);
    }



    const isCalendar = verifyBoxName(boxName, "calendar");
    const isSettings = verifyBoxName(boxName, "settings");
    const isContact = verifyBoxName(boxName, "contact");

    const canUseAiChat =
        !!userPermissions?.aiFeatures && !isCalendar && !isSettings && !isContact;

    const toggleAiChat = useCallback(() => {
        setIsAiChatOpen(!isAiChatOpen);
    }, [isAiChatOpen, setIsAiChatOpen]);

    useShortcutAction('open_ai_chat', toggleAiChat, canUseAiChat);

    const mountFilterMonthDropdown = useFlatpickrMonthDropdown(0);
    const mountFilterMonthDropdownRef = useRef(mountFilterMonthDropdown);
    mountFilterMonthDropdownRef.current = mountFilterMonthDropdown;

    // Keep options referentially stable so selecting the first range date
    // does not remount Flatpickr and close the calendar prematurely.
    const filterDateFlatpickrOptions = useMemo(() => ({
        mode: 'range' as const,
        dateFormat: 'd-m-Y',
        allowInput: true,
        // Stay open after the first date so the user can pick an end date.
        // Close when the range is complete (second date, or same date clicked again).
        // Outside click still closes via Flatpickr's default blur behavior.
        closeOnSelect: false,
        onReady: (_dates: Date[], _str: string, instance: any) => {
            mountFilterMonthDropdownRef.current(instance);
        },
    }), []);

    const isSearchDebouncing =
        searchText.trim().length > 0 &&
        searchText.trim() !== debouncedSearchText.trim();
    const showDropdownLoader =
        !isFullSearchLoading &&
        (isDropdownSearchLoading || isSearchDebouncing);

    return (
        <div className={`mail-details-header ${isCalendar ? 'is-calendar-header' : ''} ${isCalendar && !isDesktop ? 'calendar-mobile-header-wrap' : ''}`}>
            {isCalendar ? (
                <Suspense fallback={<CalendarHeaderFallback isDesktop={isDesktop} title={calendarTitle} />}>
                    <CalendarHeader />
                </Suspense>
            ) : (
                <>
                    <div className="d-flex align-items-center">
                        {/*Moblie  Sidebar Menu Toggle Button */}
                        {!isDesktop && (
                            <button
                                className="btn hover-link me-2"
                                style={{ width: "24px", height: "24px" }}
                                type="button"
                                onClick={toggleSidebarHandler}
                            >
                                <InteractiveIcon
                                    defaultIcon={
                                        (isMobile ? isSidebarExpandedMobile : !isSidebarOpen)
                                            ? sidebarcloseIcon
                                            : sidebaropenIcon
                                    }
                                    hoverIcon={
                                        (isMobile ? isSidebarExpandedMobile : !isSidebarOpen)
                                            ? sidebarcloseHoverIcon
                                            : sidebaropenHoverIcon
                                    }
                                    activeIcon=""
                                    isActive={false}
                                    alt="Toggle Sidebar"
                                    className="interactive-icon hover-image"
                                    renderAs="img"
                                    tooltip="Toggle Menu"
                                />
                            </button>
                        )}

                        {/* LEFT: Dynamic header section */}
                        <div className="d-flex align-items-center two-sc-in" id="dynamicHeaderSection">
                            <h2 className="box-title" id="boxTitle" title={boxTitle}>{boxTitle}</h2>
                            {!isSettings && !isContact && totalEmailBadge > 0 && readUnreadFilter !== 'read' && (
                                <span className="badge" id="boxBadge">{totalEmailBadge}</span>
                            )}
                        </div>
                    </div>

                    {!isSettings && !isCalendar && !isContact && (
                        <>
                            {/* CENTER: Search Bar */}
                            <div className="two-sc-in d-flex align-items-center justify-content-center flex-grow-1">
                                <div className={`top-search ${isResponsiveSearch ? 'show-search' : ''}`} id="topSearch">
                                    <div className="top-search-container">
                                        <div className="input-icon-add">
                                            <div className="form-group input-big t-search-group inbox-more mb-0">
                                                <img src={searchIcon} alt="Search" className="input-icon-1 search-icon" />
                                                {/* Mobile-back-btn-only */}
                                                <button type="button" className="btn hover-link input-icon-1 monile-back-btn" onClick={() => setIsResponsiveSearch(false)}>
                                                    <InteractiveIcon
                                                        defaultIcon={backBtnIcon}
                                                        hoverIcon={backBtnIconHover}
                                                        activeIcon=""
                                                        isActive={false}
                                                        alt=""
                                                        className="interactive-icon hover-image"
                                                        renderAs="img"
                                                        tooltip="Back"
                                                        customStyle={{
                                                            width: '20px',
                                                            height: '20px',
                                                        }}
                                                    />
                                                </button>

                                                <input
                                                    type="search"
                                                    className="form-control dropdown-toggle navTopSearchDropdown-cm top-search-form-control"
                                                    placeholder="Search..."
                                                    id="navTopSearchDropdown1"
                                                    autoComplete="off"
                                                    aria-expanded="false"
                                                    value={searchText}
                                                    onChange={(e) => {
                                                        const value = e.target.value;
                                                        setSearchText(value);
                                                        syncFilterFormFromQuery(value);
                                                        if (value.trim()) {
                                                            allowSearchDropdownRef.current = true;
                                                            setIsSearchResultDropdownOpen(true);
                                                        }
                                                    }}
                                                    onFocus={() => setIsSearchResultDropdownOpen(true)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            void executeSearchFromQuery();
                                                        }
                                                    }}
                                                />

                                                {isFullSearchLoading && (
                                                    <div className="btn-loader" aria-live="polite" aria-busy="true">
                                                        <SearchFadeLoader label="Searching" />
                                                    </div>
                                                )}

                                                <div
                                                    className={`dropdown-menu dropdown-menu-end t-search-dropdown-menu more-list white-scroll-bar searchEmailDropdown-cm t-search-dropdown-menu-home-action ${isSearchResultDropdownOpen ? 'show' : ''}`}
                                                    id="searchEmailDropdown1"
                                                    aria-labelledby="navTopSearchDropdown1"
                                                    data-simplebar
                                                    data-simplebar-auto-hide="false"
                                                >
                                                    <ul>
                                                        {showDropdownLoader ? (
                                                            <li className="no-result">
                                                                <div className="subject-search subject-search--loading">
                                                                    <div className="subject text-center mb-0">
                                                                        Searching...
                                                                    </div>
                                                                    <SearchFadeLoader
                                                                        className="search-fade-loader--dropdown"
                                                                        label="Searching"
                                                                    />
                                                                </div>
                                                            </li>
                                                        ) : searchResults.length > 0 ? (
                                                            searchResults.map((email) => (
                                                                <Suspense key={email.uid} fallback={null}>
                                                                    <SearchEmailRow
                                                                        key={email.uid}
                                                                        email={email}
                                                                        searchTerm={searchText}
                                                                        onEmailClick={(email, isSearch = true) =>
                                                                            openEmailDetailHandler(boxName, email.uid, email.messageId, isSearch, (email as { _id?: string })._id)
                                                                        }
                                                                    />
                                                                </Suspense>
                                                            ))
                                                        ) : noResult ? (
                                                            <li className="no-result">
                                                                <div className="subject-search">
                                                                    <div className="subject text-center">
                                                                        No recent items match your search.
                                                                    </div>
                                                                </div>
                                                            </li>
                                                        ) : (
                                                            <li className="no-result">
                                                                <div className="subject-search">
                                                                    <div className="subject text-center">
                                                                        Type to search emails...
                                                                    </div>
                                                                </div>
                                                            </li>
                                                        )}
                                                    </ul>
                                                    {!showDropdownLoader && searchResults.length > 0 && (
                                                        <div className="all-search-result-show" onClick={showAllSearchResult}>
                                                            <div className="d-flex align-items-center justify-content-strat">
                                                                <img src={searchIcon} className="me-2" alt="" width={18} height={18} />
                                                                <div className="subject">All search results for <span className="all-search-result" id="searchQuery">'{searchText}'</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Search filters */}
                                        <div className="top-filter inbox-more">
                                            <div className="top-filter__actions">
                                                {searchText.length > 0 && (
                                                    <button type="button" className="btn-new hover-link clearSearchBtn-cm" onClick={() => resetSearch()}>
                                                        <InteractiveIcon
                                                            defaultIcon={btnCloseIcon}
                                                            hoverIcon={btnCloseIconHover}
                                                            activeIcon=""
                                                            isActive={false}
                                                            alt=""
                                                            className="interactive-icon hover-image"
                                                            renderAs="img"
                                                            tooltip="Back"
                                                            customStyle={{
                                                                width: '20px',
                                                                height: '20px',
                                                            }}
                                                        />
                                                    </button>
                                                )}

                                                <button type="button"
                                                    className="btn btnic btn-grey dropdown-toggle t-filter-btn hover-link search-d-Btn-cm"
                                                    onClick={toggleFilterDropdown}
                                                    aria-expanded={isFilterDropdownOpen}
                                                >
                                                    <InteractiveIcon
                                                        defaultIcon={functionIcon}
                                                        hoverIcon={functionIconHover}
                                                        activeIcon=""
                                                        isActive={false}
                                                        alt=""
                                                        className="interactive-icon hover-image"
                                                        renderAs="img"
                                                        tooltip="Show search option"
                                                    />
                                                </button>
                                            </div>

                                            {/* Filter dropdown */}
                                            <div id="filterEmailFormSection" className={`dropdown-menu dropdown-menu-end t-filter-dropdown-menu more-list ${isFilterDropdownOpen ? 'show' : ''}`}>
                                                <form id="filterEmailForm">
                                                    <div className="filter-body">
                                                        <div className="form-group form-row select2-profile">
                                                            <label className="control-label">From</label>
                                                            <Controller
                                                                name="from"
                                                                control={control}
                                                                render={({ field }) => (
                                                                    <Select2Wrapper
                                                                        value={field.value || []}
                                                                        onChange={field.onChange}
                                                                        options={contacts}
                                                                        onInputChange={searchContacts}
                                                                        onOpen={fetchContacts}
                                                                        onClose={resetContactSuggestions}
                                                                        onLoadMore={loadMoreContacts}
                                                                        hasMore={hasMoreContacts}
                                                                        isLoading={isLoadingContacts}
                                                                        isLoadingMore={isLoadingMoreContacts}
                                                                        showSuggestionBadge={true}
                                                                        placeholder="Select or type to add"
                                                                        isMulti={true}
                                                                    />
                                                                )}
                                                            />
                                                        </div>

                                                        <div className="form-group form-row select2-profile">
                                                            <label className="control-label">To</label>
                                                            <Controller
                                                                name="to"
                                                                control={control}
                                                                render={({ field }) => (
                                                                    <Select2Wrapper
                                                                        value={field.value || []}
                                                                        onChange={field.onChange}
                                                                        options={contacts}
                                                                        onInputChange={searchContacts}
                                                                        onOpen={fetchContacts}
                                                                        onClose={resetContactSuggestions}
                                                                        onLoadMore={loadMoreContacts}
                                                                        hasMore={hasMoreContacts}
                                                                        isLoading={isLoadingContacts}
                                                                        isLoadingMore={isLoadingMoreContacts}
                                                                        showSuggestionBadge={true}
                                                                        placeholder="Select or type to add"
                                                                        isMulti={true}
                                                                    />
                                                                )}
                                                            />
                                                        </div>

                                                        <div className="form-group form-row">
                                                            <label className="control-label">Subject</label>
                                                            <Controller
                                                                name="subject"
                                                                control={control}
                                                                render={({ field }) => (
                                                                    <input
                                                                        type="text"
                                                                        id="filterSubject"
                                                                        className="form-control"
                                                                        {...field}
                                                                    />
                                                                )}
                                                            />
                                                        </div>

                                                        <div className="form-group form-row">
                                                            <label className="control-label">Has the words</label>
                                                            <Controller
                                                                name="hasWord"
                                                                control={control}
                                                                render={({ field }) => (
                                                                    <input
                                                                        type="text"
                                                                        id="filterHasWord"
                                                                        className="form-control"
                                                                        {...field}
                                                                    />
                                                                )}
                                                            />
                                                        </div>

                                                        <div className="form-group form-row">
                                                            <label className="control-label">Doesn't have</label>
                                                            <Controller
                                                                name="doesNotHave"
                                                                control={control}
                                                                render={({ field }) => (
                                                                    <input
                                                                        type="text"
                                                                        id="filterDoesNotHave"
                                                                        className="form-control"
                                                                        {...field}
                                                                    />
                                                                )}
                                                            />
                                                        </div>

                                                        <div className="form-group form-row">
                                                            <label className="control-label">Attachment Size</label>
                                                            <div className="input-control">
                                                                <Controller
                                                                    name="attachmentSize"
                                                                    control={control}
                                                                    render={({ field }) => (
                                                                        <Select2Wrapper
                                                                            value={field.value || null}
                                                                            onChange={field.onChange}
                                                                            options={[
                                                                                { label: "Select one", value: "" },
                                                                                ...ATTACHMENT_SIZE_OPTIONS.map((opt) => ({
                                                                                    label: opt.label,
                                                                                    value: opt.value,
                                                                                })),
                                                                            ]}
                                                                            placeholder="Select one"
                                                                            isMulti={false}
                                                                        />
                                                                    )}
                                                                />
                                                            </div>
                                                        </div>

                                                        <div className="form-group">
                                                            <label className="control-label">Date</label>
                                                            <div className="input-icon-add">
                                                                <img src={dateIcon} alt="" className="input-icon-1" />
                                                                <Controller
                                                                    name="dateRange"
                                                                    control={control}
                                                                    render={({ field }) => (
                                                                        <Suspense fallback={<input className="form-control" placeholder="Loading date picker..." readOnly />}>
                                                                            <Flatpickr
                                                                                value={field.value as Date[] | undefined}
                                                                                onChange={(dates, _dateStr, instance) => {
                                                                                    field.onChange(dates);
                                                                                    // Close once the user finishes a range, or confirms a
                                                                                    // single day by clicking the same date again.
                                                                                    if (dates.length === 2) {
                                                                                        instance.close();
                                                                                    }
                                                                                }}
                                                                                options={filterDateFlatpickrOptions}
                                                                                className="form-control DateRangePickerStaticTop"
                                                                                placeholder="Select date range"
                                                                            />
                                                                        </Suspense>
                                                                    )}
                                                                />
                                                            </div>
                                                        </div>

                                                        <div className="form-group form-row">
                                                            <label className="control-label">Search in</label>
                                                            <div className="input-control">
                                                                <Controller
                                                                    name="boxName"
                                                                    control={control}
                                                                    render={({ field }) => (
                                                                        <Select2Wrapper
                                                                            value={field.value || null}
                                                                            onChange={(value) => field.onChange(value ?? '')}
                                                                            options={searchInFolderOptions}
                                                                            placeholder="All mailboxes"
                                                                            isMulti={false}
                                                                        />
                                                                    )}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="filter-footer">
                                                        <button type="button" className="btn-new " onClick={handleReset}>Reset</button>
                                                        <div className="d-flex align-items-center">
                                                            <button
                                                                type="button"
                                                                className="btn-new search-create-filter me-2"
                                                                id="createRuleBtn"
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    e.stopPropagation();
                                                                    handleCreateRuleModal();
                                                                }}
                                                            >
                                                                Create Filter
                                                            </button>
                                                            <button type="button" className="btn-new btn-new-bg searchBtn-cm" onClick={handleSubmit((data) => onSubmit(data),
                                                                (errors) => {
                                                                    console.log('Form validation errors:', errors)
                                                                })}>Search
                                                            </button>
                                                        </div>
                                                    </div>
                                                </form>
                                            </div>

                                            {/*Create Rule Form */}
                                            <Suspense fallback={null}>
                                                <CreateRuleForm
                                                    isModalOpen={isCreateRuleModalOpen}
                                                    onReset={handleCreateRuleModalReset}
                                                    submitForm={(data) => handleOnSubmitForCreateRule(data)}
                                                />
                                            </Suspense>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                </>
            )}

            {/* RIGHT: Ask AI (centered in gap on desktop) + Profile */}
            <div className={`mail-header-right two-sc-in${isMobilebig ? ' mail-header-right--compact' : ''}`}>
                {/* Workspace Switcher — only shown when user has multiple workspaces */}
                {isDesktop && (
                    <WorkspaceSwitcher onSwitch={() => setIsProfileOpen(false)} />
                )}
                {/* Ask AI — sparkle icon (same as AI Labels), centered on desktop */}
                {canUseAiChat && !isMobilebig && (
                    <div className="ask-ai-btn-slot">
                        <button
                            type="button"
                            className={`ask-ai-icon-btn${isAiChatOpen ? ' is-active' : ''}`}
                            onClick={toggleAiChat}
                            title="Find in mail with AI (Ctrl+D)"
                            aria-label="Find in mail with AI"
                            aria-expanded={isAiChatOpen}
                            aria-controls="ai-chat-panel"
                        >
                            <img
                                src={aiLabelsIcon}
                                alt=""
                                width={22}
                                height={22}
                                className="ask-ai-btn__icon"
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                )}

                <div className="mail-header-right__end">
                {/* Ask AI — same icon in the action cluster on mobile */}
                {canUseAiChat && isMobilebig && (
                    <div className="ask-ai-btn-slot ask-ai-btn-slot--mobile">
                        <button
                            type="button"
                            className={`ask-ai-icon-btn${isAiChatOpen ? ' is-active' : ''}`}
                            onClick={toggleAiChat}
                            title="Find in mail with AI"
                            aria-label="Find in mail with AI"
                            aria-expanded={isAiChatOpen}
                            aria-controls="ai-chat-panel"
                        >
                            <img
                                src={aiLabelsIcon}
                                alt=""
                                width={22}
                                height={22}
                                className="ask-ai-btn__icon"
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                )}
                {/* Mobile-serch-btn */}
                {!isCalendar && !isSettings && !isContact && (
                    <button type="button" className="btn hover-link input-icon-1 mobile-search-btn icon-hover-effect ms-2 me-2" onClick={() => setIsResponsiveSearch(!isResponsiveSearch)} >
                        <InteractiveIcon
                            defaultIcon={searchIcon}
                            hoverIcon={searchIconHover}
                            activeIcon=""
                            isActive={false}
                            alt=""
                            className="interactive-icon hover-image"
                            renderAs="img"
                            tooltip="Search"
                            customStyle={{
                                width: '20px',
                                height: '20px',
                            }}
                        />
                    </button>
                )}
                
                {isCalendar && isDesktop && (
                    <div className="form-group recurrence-div mb-0 me-3" id="calendarViewDropdownSection">
                        <Select2Wrapper
                            value={calendarView}
                            onChange={(value) => {
                                if (!value) return;
                                const view = value as CalendarView;
                                setCalendarView(view);
                                changeView(view);
                            }}
                            options={[
                                { label: "Month", value: "dayGridMonth" },
                                { label: "Week", value: "timeGridWeek" },
                                { label: "Day", value: "timeGridDay" }
                            ]}
                            typeable={false}
                            placeholder="Select one"
                            isMulti={false}
                        />
                    </div>
                )}

                <Dropdown
                    className="mail-profile-dropdown"
                    show={isProfileOpen}
                    // Nested Add Account modal / account more-menu are portaled outside the
                    // dropdown; disable root-close so those outside clicks don't dismiss profile.
                    autoClose={profileNestedOverlayOpen ? false : true}
                    onToggle={(nextShow, meta) => {
                        const source = (meta as { source?: string } | undefined)?.source;
                        if (!nextShow && profileNestedOverlayOpenRef.current && source !== 'click') {
                            return;
                        }
                        if (wasSwipeGesture() || isSwipeSwitchingAccount) return;
                        if (isMobile && !nextShow) {
                            return;
                        }
                        setIsProfileOpen(nextShow);
                        if (nextShow) {
                            setIsAiChatOpen(false);
                        }
                    }}
                >
                    <Dropdown.Toggle className="btn btn-secondary dropdown-toggle d-flex align-items-center">
                        <div className={`d-block${isCalendar ? ' calendar-header-profile-text' : ''}`} id="profileBox">
                            <span className="mail-profile-name d-block text-end" id="profileName"> {profileName}</span>
                            <span className="mail-profile-id d-block text-end" id="profileEmail"> {profileEmail}</span>
                        </div>
                        <span
                            className={`mail-profile-label${hasMultipleAccounts ? ' account-swipe-avatar' : ''}${isSwipeSwitchingAccount ? ' is-switching' : ''}`}
                            id="profileInitial"
                            title={hasMultipleAccounts ? 'Swipe up or down to switch accounts' : undefined}
                            {...(hasMultipleAccounts && !isDesktop
                                ? {
                                    ...accountSwipeHandlers,
                                    onTouchEnd: (e) => {
                                        accountSwipeHandlers.onTouchEnd(e);
                                        if (wasSwipeGesture() || isSwipeSwitchingAccount) {
                                            setIsProfileOpen(false);
                                        }
                                    },
                                    onClick: (e) => {
                                        if (wasSwipeGesture() || isSwipeSwitchingAccount) {
                                            e.preventDefault();
                                            e.stopPropagation();
                                        }
                                    },
                                }
                                : {})}
                        >
                            {hasMultipleAccounts ? (
                                <span
                                    className={`account-swipe-avatar-track${isSettling ? ' is-settling' : ''}`}
                                    style={{ transform: `translateY(${dragOffset}px)` }}
                                >
                                    {prevInitials && (
                                        <span className="account-swipe-avatar-item is-adjacent is-prev" aria-hidden>
                                            {prevInitials}
                                        </span>
                                    )}
                                    <span className="account-swipe-avatar-item">{avatarInitials}</span>
                                    {nextInitials && (
                                        <span className="account-swipe-avatar-item is-adjacent is-next" aria-hidden>
                                            {nextInitials}
                                        </span>
                                    )}
                                </span>
                            ) : (
                                profileInitial
                            )}
                        </span>
                    </Dropdown.Toggle>
                    <Dropdown.Menu className="dropdown-menu dropdown-menu-lg-end mail-profile-box p-0">
                        <button
                            type="button"
                            className="mail-profile-close-btn-mobile btn icon-hover-effect"
                            onClick={closeProfileModalMobile}
                        >
                            <InteractiveIcon
                                defaultIcon={closeIcon}
                                hoverIcon={closeIconHover}
                                activeIcon=""
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image"
                                renderAs="img"
                                tooltip=""
                            />
                        </button>
                        <div className="profile-sec-new-box">
                            <div className={`profile-sec-people${isOrgWorkspace && orgName ? ' profile-sec-people--org' : ''}`}>
                                <div className="profile-sec-people-sub text-center">
                                    <div className="profile-sec-image mb-3" id="profileInitial1">
                                        {profileInitial}
                                    </div>
                                    <span className="profile-sec-people-sub-mail-profile-name d-block text-center"
                                        id="profileName1"> {profileName}</span>
                                    <span className="profile-sec-people-sub-mail-profile-id d-block copy-text text-center"
                                        id="profileEmail1"> {profileEmail}</span>
                                    {/* Org name badge — same placement as other profile identity cues */}
                                    {isOrgWorkspace && orgName && (
                                        <span className="profile-org-name-badge">
                                            {orgName}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="profile-and-accont-wrapper">
                                {/* Add Account section — hidden for org workspace users */}
                                {!isOrgWorkspace && (
                                <AccountSwitcher
                                onAccountSwitch={() => setIsProfileOpen(false)}
                                onNestedOverlayChange={handleProfileNestedOverlayChange}
                            />
                                )}
                            <ul className="profile-link-list">
                                {/* Admin Panel — only for org admins; same row pattern as other profile actions */}
                                {isOrgAdmin && (
                                <li className="profile-link-items">
                                    <a href="/org-admin" className="profile-link hover-link"
                                        onClick={(e) => { e.preventDefault(); setIsProfileOpen(false); navigate('/org-admin'); }}>
                                        <InteractiveIcon
                                            defaultIcon={adminPanelIcon}
                                            hoverIcon={adminPanelIconHover}
                                            activeIcon=""
                                            isActive={false}
                                            alt=""
                                            className="interactive-icon hover-image"
                                            renderAs="img"
                                            tooltip=""
                                        />
                                        Admin Panel
                                    </a>
                                </li>
                                )}
                                <li className="profile-link-items">
                                    <a href="#" className="profile-link hover-link" onClick={openChangeImapSmtpPasswordModal}>
                                        <InteractiveIcon
                                            defaultIcon={changePasswordNewIcon}
                                            hoverIcon={changePasswordNewIconHover}
                                            activeIcon=""
                                            isActive={false}
                                            alt=""
                                            className="interactive-icon hover-image"
                                            renderAs="img"
                                            tooltip=""
                                        />Change IMAP/SMTP Configuration</a>
                                </li>
                                <li className="profile-link-items">
                                    <a href="#" className="profile-link hover-link" onClick={openChangePasswordModal}>
                                        <InteractiveIcon
                                            defaultIcon={changePasswordIcon}
                                            hoverIcon={changePasswordIconHover}
                                            activeIcon=""
                                            isActive={false}
                                            alt=""
                                            className="interactive-icon hover-image"
                                            renderAs="img"
                                            tooltip=""
                                        />Change password</a>
                                </li>
                                <li className="profile-link-items">
                                    <a href="#" className="profile-link hover-link" onClick={handleLogout}>
                                        <InteractiveIcon
                                            defaultIcon={logoutIcon}
                                            hoverIcon={logoutIconHover}
                                            activeIcon=""
                                            isActive={false}
                                            alt=""
                                            className="interactive-icon hover-image"
                                            renderAs="img"
                                            tooltip=""
                                        />Logout</a>
                                </li>
                            </ul>
                            </div>
                            <div className="profile-footer d-flex align-items-center justify-content-between">
                                <span className="mailspot-version-number">V 1.0</span>
                                <span className="powered-sec">
                                    Powered by
                                    <a href="#" className="ms-2">
                                        <img src={enlivenLogo} alt="" />
                                    </a>
                                </span>
                            </div>
                        </div>
                    </Dropdown.Menu>
                </Dropdown>
                </div>
            </div>
        </div>
    );
};

export default Header;