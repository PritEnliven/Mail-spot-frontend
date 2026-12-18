import mailBoxLogoImage from '@images/mailspot-login-logo.svg';
import mailBoxLogo40 from '@images/mail-spot-40-logo.svg';
import composeIcon from '@images/Compose-icon.svg';
import navCollapseIcon from '@images/nav-collepse-icon.svg';
import navExpandIconHover from '@images/nav-collepse-icon-hover.svg';
import navCollapseIconHover from "@images/nav-collepse-icon-hover-2.svg";
import menuIcon from "@images/menu-icon.svg";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SidebarItem from '../../features/emails/SidebarItem';
import SidebarSkeletonLoader from '@components/ui/SidebarSkeletonLoader';
import { useNavigate, useLocation } from 'react-router-dom';
import { useMailData, useMailUI, useContacts, useCalendar } from '../../context/index';
import { useAccount } from '@context/AccountContext';
import { getBoxes } from '@services/mailbox/mailboxService';
import { CustomFolderSection } from '../ui/sidebar/CustomFolderSection';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import {
    verifyBoxName,
    buildCustomFolderTree,
    resolveAllSidebarItems,
    getLocalFolderIdFromBoxName,
    isLocalBoxName,
    isAiLabelBoxName,
    getAiLabelKeyFromBoxName,
    buildAiLabelBoxName,
} from '@utils/emailUtil';
import { deleteCustomBox } from '@services/customBox/customBoxService';
import { deleteLocalFolder } from '@services/localFolder/localFolderService';
import { deleteAiLabel, listAiLabels, type AiLabel } from '@services/aiService/aiLabelService';
import { showError, showSuccess } from '@components/ui/toast/toastNotification';
import { useSidebarFadeScrollbar } from '@hooks/useScrollFade';
import { readMailSessionCache, writeMailSessionCache } from '@utils/mailSessionCache';
import eventIcon from '@images/calendar-event-icon-white.svg';
import { useScreen } from '@context/ScreenContext';
import { writableCalendars } from '@utils/calendarPermissionUtil';
import {
    clearEmailDetailActionKeyboardFocus,
    focusPrevEmailDetailAction,
    isEmailDetailActionKeyboardActive,
} from '@utils/emailDetailActionKeyboardUtil';

const AI_LABEL_DEFAULT_COLOR = '#FF8A00';

type SidebarNavItem = { id: string; boxName: string; label: string };

type SidebarTravelItem = {
    id: string;
    boxName: string;
    label: string;
    kind: 'mailbox' | 'aiLabel';
};

const isSidebarTravelBlockedTarget = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return false;
    if (target.isContentEditable) return true;
    return Boolean(
        target.closest(
            'input, textarea, select, [contenteditable="true"], .ck-editor, .ck-content, .modal, [role="dialog"], .ai-chat-panel, .react-select__control, .react-select__menu'
        )
    );
};

/** Only block keys while the user is actually typing in a field. */
const isActivelyTyping = () => {
    const el = document.activeElement as HTMLElement | null;
    if (!el) return false;
    const tag = el.tagName;
    if (tag === 'TEXTAREA') return true;
    if (tag === 'SELECT') return true;
    if (tag === 'INPUT') {
        const type = (el as HTMLInputElement).type || 'text';
        return !['button', 'checkbox', 'radio', 'submit', 'reset', 'file'].includes(type);
    }
    if (el.isContentEditable) return true;
    return Boolean(el.closest('.ck-content, .ck-editor, .ai-chat-panel textarea, .ai-chat-panel input'));
};

const normalizeTravelBoxName = (value?: string | null) => {
    if (!value) return '';
    try {
        return decodeURIComponent(value).trim().toLowerCase();
    } catch {
        return value.trim().toLowerCase();
    }
};

const scrollSidebarFocusIntoView = () => {
    window.requestAnimationFrame(() => {
        const scroller = document.querySelector<HTMLElement>('#navbarList .nav-custom-scroll-content');
        const focused = document.querySelector<HTMLElement>(
            '#navbarList .m-link.is-keyboard-focus'
        );
        if (!focused) return;
        if (scroller && scroller.contains(focused)) {
            const scrollerRect = scroller.getBoundingClientRect();
            const focusedRect = focused.getBoundingClientRect();
            if (focusedRect.top < scrollerRect.top) {
                scroller.scrollTop -= scrollerRect.top - focusedRect.top + 8;
            } else if (focusedRect.bottom > scrollerRect.bottom) {
                scroller.scrollTop += focusedRect.bottom - scrollerRect.bottom + 8;
            }
            return;
        }
        focused.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
};

const getActiveSidebarItem = (pathname: string, items: SidebarNavItem[]) => {
    const pathParts = pathname.split('/');
    const urlBoxName = decodeURIComponent(pathParts[pathParts.length - 1]);

    if (!urlBoxName || !items.length) return null;

    if (urlBoxName === 'settings') {
        return items.find(item => item.id.includes('settings') || item.boxName === 'settings') ?? null;
    }

    if (urlBoxName === 'calendar') {
        return items.find(item => item.id.includes('calendar') || item.boxName === 'calendar') ?? null;
    }

    if (urlBoxName === 'contact') {
        return items.find(item => item.id.includes('contact') || item.boxName === 'contact') ?? null;
    }

    return items.find(item => item.boxName === urlBoxName) ?? null;
};

const LeftPanel = () => {

    const navigate = useNavigate();
    const location = useLocation();
    const { sidebarSectionScrollbarRef, handleRef, scrollRef, fadeTopRef, fadeBottomRef } = useSidebarFadeScrollbar();
    const { calendars, setIsCalendarAllSearchActive } = useCalendar();

    const { boxName, setBoxName, setPagination, setBoxTitle, fetchEmails,
        sidebarState,
        sidebarItems,
        setSidebarItems,
        setEmails,
        emails,
        setEmailDetailSelected,
        setActiveEmailMessageId,
        activeEmailMessageId,
        allSearchResult,
        setAllSearchResult,
        setSidebarStateFromAPI,
        refreshSidebarFolders,
        clearMailSearch,
        isSidebarDataReady,
        userPermissions } = useMailData();
    const { setToolbarState, openModal, closeModal, activeModals, isMailListOpen, setIsMailListOpen, isSidebarOpen, setIsSidebarOpen, isSidebarExpandedMobile, setIsSidebarExpandedMobile, activeBoxId, setActiveBoxId, isAiChatOpen, emailListKeyboardFocusId, setEmailListKeyboardFocusId, isEmailListKeyboardActive, setIsEmailListKeyboardActive, sidebarKeyboardFocusId, setSidebarKeyboardFocusId, returnKeyboardFocusToSidebar, setSidebarHomeBoxId, collapsedGroups } = useMailUI();
    const { fetchContacts } = useContacts();
    const { isMobile } = useScreen();
    const { activeAccountId } = useAccount();
    const [isRefreshingFolders, setIsRefreshingFolders] = useState(false);
    const [aiLabels, setAiLabelsState] = useState<AiLabel[]>(
        () => readMailSessionCache<AiLabel[]>('aiLabels', activeAccountId) ?? []
    );
    const setAiLabels = useCallback((list: AiLabel[]) => {
        setAiLabelsState(list);
        writeMailSessionCache('aiLabels', activeAccountId, list);
    }, [activeAccountId]);
    /** Arrow/Page travel highlight — no mailbox fetch until Enter. */
    const keyboardFocusId = sidebarKeyboardFocusId;
    const setKeyboardFocusId = setSidebarKeyboardFocusId;

    const aiFeaturesEnabled = Boolean(userPermissions?.aiFeatures);

    const customFolders = useMemo(() => {
        const items = sidebarItems.filter(item => item.category === 'customBoxes');
        return buildCustomFolderTree(items);
    }, [sidebarItems]);

    const localFolders = useMemo(() => {
        return sidebarItems.filter(item => item.category === 'localFolders');
    }, [sidebarItems]);

    const aiLabelFolders = useMemo(
        () =>
            aiLabels.map((label) => ({
                id: `ai-label-${label._id}`,
                name: label.name,
                color: label.color || AI_LABEL_DEFAULT_COLOR,
                icon: '',
                value: buildAiLabelBoxName(label._id),
                depth: 0,
            })),
        [aiLabels]
    );

    const sidebarActiveBoxId = allSearchResult ? '' : activeBoxId;

    // First load only (no cached folders yet): show the folder skeleton.
    // Later refreshes keep the real list on screen.
    const showSidebarSkeleton = !isSidebarDataReady && sidebarState.boxes.length === 0;

    const refreshAiLabels = useCallback(async () => {
        if (!aiFeaturesEnabled) {
            setAiLabels([]);
            return;
        }
        try {
            const response = await listAiLabels();
            const list = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response)
                    ? response
                    : [];
            setAiLabels(list);
        } catch (error: any) {
            showError(error?.message || 'Failed to load labels');
        }
    }, [aiFeaturesEnabled, setAiLabels]);

    useEffect(() => {
        void refreshAiLabels();
    }, [refreshAiLabels]);


    useEffect(() => {
        if (allSearchResult) {
            setActiveBoxId('');
        }
    }, [allSearchResult]);

    // Sync active sidebar item when URL changes (e.g. navigated from compose modal)
    useEffect(() => {
        if (allSearchResult) return;

        const pathParts = location.pathname.split('/');
        const urlBoxName = decodeURIComponent(pathParts[pathParts.length - 1] || '');

        if (!urlBoxName) return;

        if (isAiLabelBoxName(urlBoxName)) {
            const labelKey = getAiLabelKeyFromBoxName(urlBoxName);
            const label = aiLabels.find(
                (item) => item._id === labelKey || item.name === labelKey
            );
            if (label) {
                setActiveBoxId(`ai-label-${label._id}`);
                setBoxTitle(label.name);
                setBoxName(buildAiLabelBoxName(label._id));
            } else {
                setActiveBoxId(labelKey ? `ai-label-${labelKey}` : '');
                setBoxTitle(labelKey || 'Label');
                setBoxName(urlBoxName);
            }
            return;
        }

        if (sidebarItems.length === 0) return;

        // Special handling for settings route
        if (urlBoxName === 'settings') {
            const settingsItem = sidebarItems.find(item =>
                item.id.includes('settings') || item.boxName === 'settings'
            );
            if (settingsItem) {
                setActiveBoxId(settingsItem.id);
                setBoxTitle(settingsItem.label);
                setBoxName(settingsItem.boxName);
            }
        } else if (urlBoxName === 'contact') {
            const contactItem = sidebarItems.find(item =>
                item.id.includes('contact') || item.boxName === 'contact'
            );
            if (contactItem) {
                setActiveBoxId(contactItem.id);
                setBoxTitle(contactItem.label);
                setBoxName(contactItem.boxName);
            }
        } else {
            const matchedItem = sidebarItems.find(item => item.boxName === urlBoxName);
            if (matchedItem) {
                setActiveBoxId(matchedItem.id);
                setBoxTitle(matchedItem.label);
                setBoxName(urlBoxName);
            }
        }
    }, [location.pathname, sidebarItems, allSearchResult, aiLabels, setActiveBoxId, setBoxTitle, setBoxName]);

    //call an api 
    useEffect(() => {
        const loadBoxes = async () => {
            try {
                // wait for API and get updated sidebar state
                const updatedSidebar: any = await setSidebarStateFromAPI();

                if (!updatedSidebar?.boxes?.length) return;

                const { boxes, customBoxes, localFolders: apiLocalFolders = [], otherMenu, boxCounts } = updatedSidebar;

                // Map to sidebarItems
                const resolvedItems = resolveAllSidebarItems(
                    boxes,
                    customBoxes,
                    otherMenu,
                    boxCounts,
                    apiLocalFolders
                );
                setSidebarItems(resolvedItems);

                const pathBox = decodeURIComponent(
                    location.pathname.split('/').pop() || ''
                );
                if (isAiLabelBoxName(pathBox)) {
                    // Title / active id synced once labels load (separate effect).
                    setBoxName(pathBox);
                } else {
                    let activeItem = getActiveSidebarItem(location.pathname, resolvedItems);

                    if (!activeItem) {
                        activeItem = resolvedItems.find(item =>
                            item.id.includes("inbox")
                        );
                    }

                    if (activeItem) {
                        setActiveBoxId(activeItem.id);
                        setBoxTitle(activeItem.label);
                    }
                }
            } catch (error) {
                console.error('Error loading boxes:', error);
            }
        };

        loadBoxes();
    }, []);

    useEffect(() => {
        if (!sidebarItems.length || allSearchResult) return;

        const pathBox = decodeURIComponent(location.pathname.split('/').pop() || '');
        if (isAiLabelBoxName(pathBox)) return;

        const activeItem = getActiveSidebarItem(location.pathname, sidebarItems);
        if (activeItem) {
            setActiveBoxId(activeItem.id);
            setBoxTitle(activeItem.label);
        }
    }, [location.pathname, sidebarItems, allSearchResult, setActiveBoxId, setBoxTitle]);

    const openComposeModal = () => {
        fetchContacts();
        openModal('compose');
    };

    const isCalendar = verifyBoxName(boxName, 'calendar');

    const changeBox = (boxName: string, boxId: string, label: string) => {
        clearMailSearch({ restoreMailbox: false });
        activeModals
            .filter(modal => modal.type !== 'compose')
            .forEach(modal => closeModal(modal.id));
        setBoxName(boxName);
        setActiveBoxId(boxId);
        setPagination(null);
        setActiveEmailMessageId(null);
        setEmailDetailSelected(null);
        setToolbarState({
            showBack: false,
            showSelectAll: true,
            showRefresh: true,
            showDelete: false,
            showMarkAsRead: false,
            showMarkAsUnread: false,
            showMove: false,
        });
        setBoxTitle(label);

        //reset search and filter
        setAllSearchResult(false);

        if (!isMailListOpen) {
            setIsMailListOpen(true);
        }

        // Close mobile sidebar on selection
        if (isMobile) {
            setIsSidebarExpandedMobile(false);
        }

        // Get current boxName from pathname
        const pathParts = location.pathname.split('/');
        const currentBoxName = pathParts[pathParts.length - 1];

        // If already on the same box, force refresh by navigating with a timestamp
        if (currentBoxName === boxName) {
            if (boxName === 'calendar') {
                setIsCalendarAllSearchActive(false);
            }
            else if (boxName === 'settings' || boxName === 'contact') {

            }
            else {
                setPagination(null);
                fetchEmails(1, boxName, false);
            }
        } else {
            setActiveEmailMessageId(null);
            setEmailDetailSelected(null);
            setBoxName(boxName);
            navigate(`/mail/${boxName}`);
        }
    };

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    }

    const openCreateFolderModal = async () => {
        const response = await getBoxes();
        if (response.boxes && response.customBoxes) {
            openModal('createCustomFolder');
            if (isMobile) {
                setIsSidebarExpandedMobile(false);
            }
        }
    };

    const openCreateLocalFolderModal = () => {
        openModal('createLocalFolder');
        if (isMobile) {
            setIsSidebarExpandedMobile(false);
        }
    };

    const openCreateAiLabelModal = () => {
        if (!aiFeaturesEnabled) return;
        openModal('createAiLabel', {
            onSuccess: refreshAiLabels,
        });
        if (isMobile) {
            setIsSidebarExpandedMobile(false);
        }
    };

    const handleRefreshFolders = async () => {
        if (isRefreshingFolders) return;
        setIsRefreshingFolders(true);
        try {
            await refreshSidebarFolders();
        } catch (error: any) {
            showError(error?.message || 'Failed to refresh folders');
        } finally {
            setIsRefreshingFolders(false);
        }
    };

    const handleEditFolder = (boxId: string) => {
        const boxData = sidebarState.customBoxes.find((box: any) => box.value.value === boxId);
        let props = {
            folderName: boxData?.value.name,
            folderIconColor: boxData?.value.color,
            parentFolder: boxData?.value.parentBox || 'noFolderSelect',
            isEdit: true,
            editFolderId: boxData?.value._id
        }
        openModal('createCustomFolder', props);
        if (isMobile) {
            setIsSidebarExpandedMobile(false);
        }
    }

    const handleEditLocalFolder = (boxNameOrId: string) => {
        const folder =
            sidebarState.localFolders.find((f: any) => f.value === boxNameOrId || f.key === boxNameOrId) ||
            sidebarState.localFolders.find((f: any) => f.folderId === boxNameOrId) ||
            sidebarItems.find(item => item.category === 'localFolders' && (item.boxName === boxNameOrId || item.folderId === boxNameOrId));

        const folderId =
            (folder as any)?.folderId ||
            getLocalFolderIdFromBoxName(boxNameOrId) ||
            boxNameOrId;

        openModal('createLocalFolder', {
            folderName: (folder as any)?.displayName || (folder as any)?.label || '',
            folderIconColor: (folder as any)?.color || undefined,
            folderId,
            isEdit: true,
        });
        if (isMobile) {
            setIsSidebarExpandedMobile(false);
        }
    };

    const handleDeleteFolder = (folderId: string, folderName: string) => {
        openModal('confirmDelete', {
            onConfirm: () => deleteFolder(folderId, folderName)
        })
        if (isMobile) {
            setIsSidebarExpandedMobile(false);
        }
    }

    const handleDeleteLocalFolder = (boxNameOrId: string, folderName: string) => {
        const folderId =
            getLocalFolderIdFromBoxName(boxNameOrId) ||
            sidebarState.localFolders.find((f: any) => f.value === boxNameOrId || f.key === boxNameOrId)?.folderId ||
            boxNameOrId;

        openModal('confirmDelete', {
            title: 'Delete Local Folder',
            message:
                'Emails in this local folder will be permanently deleted.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            onConfirm: () => deleteLocalFolderHandler(folderId, folderName, boxNameOrId),
        });
        if (isMobile) {
            setIsSidebarExpandedMobile(false);
        }
    };

    const resolveAiLabelId = (boxNameOrId: string) =>
        getAiLabelKeyFromBoxName(boxNameOrId) || boxNameOrId;

    const handleEditAiLabel = (boxNameOrId: string) => {
        if (!aiFeaturesEnabled) return;
        const labelId = resolveAiLabelId(boxNameOrId);
        const label = aiLabels.find((item) => item._id === labelId);
        if (!label) return;
        openModal('createAiLabel', {
            name: label.name,
            rulePrompt: label.rulePrompt,
            labelIconColor: label.color || AI_LABEL_DEFAULT_COLOR,
            labelId: label._id,
            isEdit: true,
            onSuccess: refreshAiLabels,
        });
        if (isMobile) {
            setIsSidebarExpandedMobile(false);
        }
    };

    const handleDeleteAiLabel = (boxNameOrId: string, labelName: string) => {
        const labelId = resolveAiLabelId(boxNameOrId);
        openModal('confirmDelete', {
            title: 'Delete Label',
            message: `delete the label "${labelName}"? Emails keep any labels already applied.`,
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            onConfirm: () => deleteAiLabelHandler(labelId, labelName),
        });
        if (isMobile) {
            setIsSidebarExpandedMobile(false);
        }
    };

    const deleteAiLabelHandler = async (labelId: string, labelName: string) => {
        const isDeletingActiveLabel =
            isAiLabelBoxName(boxName) &&
            getAiLabelKeyFromBoxName(boxName) === labelId;

        const response: any = await deleteAiLabel({ labelId });
        if (response?.statusCode === 200 || response?.data?._id) {
            showSuccess(`Label "${labelName}" deleted successfully`);
            await refreshAiLabels();
            if (isDeletingActiveLabel) {
                redirectToInbox();
            }
            return true;
        }
        showError(
            response?.message ||
            response?.error ||
            `Failed to delete label "${labelName}"`
        );
        throw new Error(response?.message || response?.error || 'Delete label failed');
    };

    const handleSelectAiLabel = (labelBoxName: string) => {
        const labelId = getAiLabelKeyFromBoxName(labelBoxName);
        const label = aiLabels.find((item) => item._id === labelId);
        if (!label) return;
        changeBox(labelBoxName, `ai-label-${label._id}`, label.name);
    };

    /** Visual order of every mailbox/folder/label/other item the sidebar can open. */
    const sidebarTravelItems = useMemo<SidebarTravelItem[]>(() => {
        const items: SidebarTravelItem[] = [];

        for (const item of sidebarItems) {
            if (item.category !== 'boxes') continue;
            items.push({ id: item.id, boxName: item.boxName, label: item.label, kind: 'mailbox' });
        }
        for (const item of customFolders) {
            items.push({ id: item.id, boxName: item.boxName, label: item.label, kind: 'mailbox' });
        }
        if (aiFeaturesEnabled) {
            for (const folder of aiLabelFolders) {
                items.push({
                    id: folder.id,
                    boxName: folder.value,
                    label: folder.name,
                    kind: 'aiLabel',
                });
            }
        }
        for (const item of localFolders) {
            items.push({ id: item.id, boxName: item.boxName, label: item.label, kind: 'mailbox' });
        }
        for (const item of sidebarItems) {
            if (item.category !== 'otherMenu') continue;
            items.push({ id: item.id, boxName: item.boxName, label: item.label, kind: 'mailbox' });
        }

        return items;
    }, [aiFeaturesEnabled, aiLabelFolders, customFolders, localFolders, sidebarItems]);

    // Left from the mail list always lands on Inbox, whichever mailbox is open.
    useEffect(() => {
        const inbox =
            sidebarTravelItems.find((item) => normalizeTravelBoxName(item.boxName) === 'inbox') ||
            sidebarTravelItems.find((item) => item.id.toLowerCase().includes('inbox'));
        setSidebarHomeBoxId(inbox?.id ?? null);
    }, [sidebarTravelItems, setSidebarHomeBoxId]);

    const travelItemsRef = useRef(sidebarTravelItems);
    const activeBoxIdRef = useRef(activeBoxId);
    const boxNameRef = useRef(boxName);
    const changeBoxRef = useRef(changeBox);
    const selectAiLabelRef = useRef(handleSelectAiLabel);
    const activeModalsRef = useRef(activeModals);
    const isAiChatOpenRef = useRef(isAiChatOpen);
    const keyboardFocusIdRef = useRef<string | null>(null);
    const emailListFocusIdRef = useRef<string | null>(null);
    const emailListKeyboardActiveRef = useRef(isEmailListKeyboardActive);
    const setEmailListFocusRef = useRef(setEmailListKeyboardFocusId);
    const setEmailListKeyboardActiveRef = useRef(setIsEmailListKeyboardActive);
    const returnToSidebarRef = useRef(returnKeyboardFocusToSidebar);
    const emailsRef = useRef(emails);
    const collapsedGroupsRef = useRef(collapsedGroups);
    const activeEmailMessageIdRef = useRef(activeEmailMessageId);
    const isMailListOpenRef = useRef(isMailListOpen);
    const setIsMailListOpenRef = useRef(setIsMailListOpen);

    travelItemsRef.current = sidebarTravelItems;
    activeBoxIdRef.current = activeBoxId;
    boxNameRef.current = boxName;
    changeBoxRef.current = changeBox;
    selectAiLabelRef.current = handleSelectAiLabel;
    activeModalsRef.current = activeModals;
    isAiChatOpenRef.current = isAiChatOpen;
    keyboardFocusIdRef.current = keyboardFocusId;
    emailListFocusIdRef.current = emailListKeyboardFocusId;
    emailListKeyboardActiveRef.current = isEmailListKeyboardActive;
    setEmailListFocusRef.current = setEmailListKeyboardFocusId;
    setEmailListKeyboardActiveRef.current = setIsEmailListKeyboardActive;
    returnToSidebarRef.current = returnKeyboardFocusToSidebar;
    emailsRef.current = emails;
    collapsedGroupsRef.current = collapsedGroups;
    activeEmailMessageIdRef.current = activeEmailMessageId;
    isMailListOpenRef.current = isMailListOpen;
    setIsMailListOpenRef.current = setIsMailListOpen;

    // Click / route change clears browse highlight so it does not drift from the open mailbox.
    useEffect(() => {
        setKeyboardFocusId(null);
        setIsEmailListKeyboardActive(false);
        setEmailListKeyboardFocusId(null);
    }, [activeBoxId, boxName, setKeyboardFocusId, setIsEmailListKeyboardActive, setEmailListKeyboardFocusId]);

    useEffect(() => {
        if (!keyboardFocusId) return;
        // Section expand can remount the row; retry once the highlight is in the DOM.
        scrollSidebarFocusIntoView();
        const timer = window.setTimeout(scrollSidebarFocusIntoView, 40);
        return () => window.clearTimeout(timer);
    }, [keyboardFocusId]);

    useEffect(() => {
        const resolveTravelIndex = (items: SidebarTravelItem[]) => {
            const focusId = keyboardFocusIdRef.current;
            if (focusId) {
                const focusedIndex = items.findIndex((item) => item.id === focusId);
                if (focusedIndex >= 0) return focusedIndex;
            }

            const currentId = activeBoxIdRef.current;
            const currentBox = normalizeTravelBoxName(boxNameRef.current);

            let index = items.findIndex((item) => currentId && item.id === currentId);
            if (index < 0 && currentBox) {
                index = items.findIndex(
                    (item) => normalizeTravelBoxName(item.boxName) === currentBox
                );
            }
            return index >= 0 ? index : 0;
        };

        const openTravelItem = (item: SidebarTravelItem) => {
            setKeyboardFocusId(null);
            emailListFocusIdRef.current = null;
            emailListKeyboardActiveRef.current = false;
            setEmailListFocusRef.current(null);
            setEmailListKeyboardActiveRef.current(false);
            if (item.kind === 'aiLabel') {
                selectAiLabelRef.current(item.boxName);
            } else {
                changeBoxRef.current(item.boxName, item.id, item.label);
            }
        };

        const onKeyDown = (event: KeyboardEvent) => {
            // Calendar owns arrow keys (view dropdown, grid). Mailbox travel must not steal them.
            if (normalizeTravelBoxName(boxNameRef.current) === 'calendar') return;
            if (
                event.target instanceof Element &&
                event.target.closest(
                    '.Calendar-main, #calendar, .fc, .calendar-mobile-header, #calendarViewDropdownSection, #calendarViewDropdownSectionMobile, .flatpickr-calendar'
                )
            ) {
                return;
            }

            const isPageKey = event.key === 'PageDown' || event.key === 'PageUp';
            const isArrowKey =
                event.key === 'ArrowDown' ||
                event.key === 'ArrowUp' ||
                event.key === 'Down' ||
                event.key === 'Up';
            const goDown =
                event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === 'Down';
            const goUp =
                event.key === 'ArrowUp' || event.key === 'PageUp' || event.key === 'Up';
            const confirm = event.key === 'Enter';
            const cancel = event.key === 'Escape';
            // Home / Left = leave the mail list and restore sidebar browse.
            const isGoToSidebar =
                event.key === 'Home' ||
                event.code === 'Home' ||
                event.key === 'ArrowLeft' ||
                event.key === 'Left' ||
                event.code === 'ArrowLeft' ||
                (event as KeyboardEvent & { keyCode?: number }).keyCode === 36;

            // End / Right = leave the sidebar and land on the mail list (right column).
            const isGoToMailList =
                event.key === 'End' ||
                event.code === 'End' ||
                event.key === 'ArrowRight' ||
                event.key === 'Right' ||
                event.code === 'ArrowRight' ||
                (event as KeyboardEvent & { keyCode?: number }).keyCode === 35;
            if (isGoToMailList) {
                // MailBoxPage may have already handled this keypress (both listen on window) —
                // handling it twice skips the first row.
                if (event.defaultPrevented) return;
                if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
                if (activeModalsRef.current.length > 0 || isAiChatOpenRef.current) return;
                // Settings page has no mail list — SettingsPage owns Right/End (field travel).
                if (normalizeTravelBoxName(boxNameRef.current) === 'settings') return;
                // Don't require the sidebar item to own DOM focus — browse highlight is visual only.
                if (isActivelyTyping()) return;

                const list = (emailsRef.current || []).filter((email: any) => {
                    const groupKey = email?.groupKey || email?.groupLabel || '';
                    if (!groupKey) return true;
                    return !collapsedGroupsRef.current.has(groupKey);
                });
                if (list.length === 0) return;

                const emailRowId = (email: any) => email?.messageId || email?._id || '';
                const browsingList =
                    emailListKeyboardActiveRef.current || Boolean(emailListFocusIdRef.current);
                const openMessageId = activeEmailMessageIdRef.current;
                // Sidebar owns the highlight (or list browse not started) → enter the list first.
                const fromSidebar =
                    !isEmailDetailActionKeyboardActive() &&
                    (Boolean(keyboardFocusIdRef.current) || !browsingList);

                // Already in the list with an email open: MailBoxPage owns End/Right →
                // detail action buttons. Do not stopPropagation — let MailBoxPage handle it.
                if (openMessageId && !fromSidebar) {
                    return;
                }

                // From the sidebar, ignore any stale list highlight — start at the open email.
                let index = fromSidebar
                    ? -1
                    : list.findIndex(
                        (email: any) => emailRowId(email) === emailListFocusIdRef.current
                    );
                if (index < 0 && openMessageId) {
                    index = list.findIndex(
                        (email: any) => emailRowId(email) === openMessageId
                    );
                }

                // From sidebar → the open email's row (or the first row).
                // Later End/Right in the list → next row on this page.
                const targetIndex = fromSidebar
                    ? (index < 0 ? 0 : index)
                    : Math.min((index < 0 ? 0 : index) + 1, list.length - 1);
                const nextId = emailRowId(list[targetIndex]);
                if (!nextId) return;

                event.preventDefault();
                event.stopPropagation();
                clearEmailDetailActionKeyboardFocus();
                setKeyboardFocusId(null);
                if (!isMailListOpenRef.current) setIsMailListOpenRef.current(true);
                emailListFocusIdRef.current = nextId;
                emailListKeyboardActiveRef.current = true;
                setEmailListKeyboardActiveRef.current(true);
                setEmailListFocusRef.current(nextId);
                window.setTimeout(() => {
                    document
                        .querySelector<HTMLElement>('#email-list .mail-message-list.is-keyboard-focus')
                        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                }, 0);
                return;
            }

            if (isGoToSidebar) {
                // MailBoxPage may have already handled this keypress (both listen on window).
                // React flushes between listeners, so handling it again would jump
                // actions → list → sidebar in one press.
                if (event.defaultPrevented) return;
                if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
                // Keep this path very permissive — Home must work even if focus is in search.
                if (isEmailDetailActionKeyboardActive()) {
                    event.preventDefault();
                    event.stopPropagation();
                    // Step back through the buttons first; only the first button leaves to the list.
                    if (focusPrevEmailDetailAction()) return;
                    clearEmailDetailActionKeyboardFocus();
                    const restoreId = activeEmailMessageIdRef.current;
                    if (restoreId) {
                        emailListFocusIdRef.current = restoreId;
                        emailListKeyboardActiveRef.current = true;
                        setEmailListKeyboardActiveRef.current(true);
                        setEmailListFocusRef.current(restoreId);
                    }
                    return;
                }
                const onMailList =
                    emailListKeyboardActiveRef.current ||
                    Boolean(emailListFocusIdRef.current);
                if (!onMailList) return;

                event.preventDefault();
                event.stopPropagation();
                clearEmailDetailActionKeyboardFocus();
                emailListFocusIdRef.current = null;
                emailListKeyboardActiveRef.current = false;
                returnToSidebarRef.current();
                window.setTimeout(() => scrollSidebarFocusIntoView(), 0);
                return;
            }

            if (!goDown && !goUp && !confirm && !cancel) return;
            if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
            // Allow held Arrow/Page keys to keep browsing; block Enter/Escape repeat.
            if (event.repeat && !goDown && !goUp) return;
            if (activeModalsRef.current.length > 0) return;
            if (isAiChatOpenRef.current) return;
            if (isSidebarTravelBlockedTarget(event.target)) return;

            // While mail-list browse is active, list owns Page/Arrow/Enter/Escape.
            // Only Home/Left (above) returns travel to the sidebar.
            if (
                (emailListKeyboardActiveRef.current || emailListFocusIdRef.current) &&
                (isPageKey || isArrowKey || confirm || cancel)
            ) {
                return;
            }

            const items = travelItemsRef.current;
            if (items.length < 1) return;

            if (cancel) {
                if (!keyboardFocusIdRef.current) return;
                event.preventDefault();
                event.stopPropagation();
                setKeyboardFocusId(null);
                return;
            }

            if (confirm) {
                const focusId = keyboardFocusIdRef.current;
                if (!focusId) return;
                const focused = items.find((item) => item.id === focusId);
                if (!focused) return;
                // Already on this mailbox — just clear the browse highlight.
                if (focused.id === activeBoxIdRef.current) {
                    event.preventDefault();
                    event.stopPropagation();
                    setKeyboardFocusId(null);
                    return;
                }
                event.preventDefault();
                event.stopPropagation();
                openTravelItem(focused);
                return;
            }

            if (items.length < 2) return;

            const index = resolveTravelIndex(items);
            const nextIndex = goDown
                ? (index + 1) % items.length
                : (index - 1 + items.length) % items.length;
            const next = items[nextIndex];
            if (!next || nextIndex === index) return;

            // Browse only — no mailbox/folder API until Enter.
            event.preventDefault();
            event.stopPropagation();
            if (emailListFocusIdRef.current) {
                setEmailListFocusRef.current(null);
            }
            setKeyboardFocusId(next.id);
        };

        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, []);

    const redirectToInbox = (updatedSidebar?: Awaited<ReturnType<typeof setSidebarStateFromAPI>>) => {
        clearMailSearch({ restoreMailbox: false });
        setActiveEmailMessageId(null);
        setEmailDetailSelected(null);
        setPagination(null);
        setEmails([]);
        setAllSearchResult(false);
        setToolbarState({
            showBack: false,
            showSelectAll: true,
            showRefresh: true,
            showDelete: false,
            showMarkAsRead: false,
            showMarkAsUnread: false,
            showMove: false,
        });

        if (!isMailListOpen) {
            setIsMailListOpen(true);
        }

        const boxCounts = updatedSidebar?.boxCounts ?? sidebarState.boxCounts;
        const resolvedItems = updatedSidebar
            ? resolveAllSidebarItems(
                updatedSidebar.boxes,
                updatedSidebar.customBoxes,
                updatedSidebar.otherMenu,
                boxCounts,
                updatedSidebar.localFolders ?? []
            )
            : sidebarItems;

        const inboxItem = resolvedItems.find(item => item.id.includes('inbox'));
        const targetBoxName = inboxItem?.boxName ?? 'INBOX';
        const targetBoxId = inboxItem?.id ?? 'box-li-0';
        const targetLabel = inboxItem?.label ?? 'Inbox';

        setBoxName(targetBoxName);
        setActiveBoxId(targetBoxId);
        setBoxTitle(targetLabel);
        navigate(`/mail/${targetBoxName}`);
    };

    const deleteFolder = async (folderId: string, folderName: string) => {
        const decodedFolderId = decodeURIComponent(folderId);
        const isDeletingActiveFolder =
            boxName === folderId ||
            boxName === decodedFolderId ||
            decodeURIComponent(boxName) === decodedFolderId;

        const response: any = await deleteCustomBox({ boxName: folderName, boxKey: folderId });

        if (response.statusCode === 200) {
            showSuccess(`Folder ${folderName} deleted successfully`);
            const updatedSidebar = await setSidebarStateFromAPI();

            if (isDeletingActiveFolder) {
                redirectToInbox(updatedSidebar);
            }

            return true;
        }

        showError(`Folder ${folderName} deleted failed`);
        return false;
    }

    const deleteLocalFolderHandler = async (folderId: string, folderName: string, boxNameKey: string) => {
        const isDeletingActiveFolder =
            isLocalBoxName(boxName) &&
            (boxName === boxNameKey ||
                getLocalFolderIdFromBoxName(boxName) === folderId);

        const response: any = await deleteLocalFolder({ folderId });

        if (response.statusCode === 200 || response.restoredCount != null || response.deletedCount != null) {
            const deletedCount = response.deletedCount ?? response.restoredCount ?? 0;
            showSuccess(
                response.message ||
                `Local folder "${folderName}" deleted${deletedCount ? `. ${deletedCount} email(s) permanently deleted` : ''}.`
            );
            const updatedSidebar = await setSidebarStateFromAPI();
            if (isDeletingActiveFolder) {
                redirectToInbox(updatedSidebar);
            }
            return true;
        }

        // 502 partial failure — folder kept; show failed emails if provided
        const failed = response?.failed;
        if (Array.isArray(failed) && failed.length > 0) {
            const preview = failed
                .slice(0, 3)
                .map((f: any) => f.reason || f.messageId)
                .join('; ');
            showError(
                response?.error ||
                response?.message ||
                `Could not delete local folder. ${failed.length} email(s) failed to delete${preview ? `: ${preview}` : ''}. Please retry.`
            );
        } else {
            showError(
                response?.error ||
                response?.message ||
                `Failed to delete local folder "${folderName}"`
            );
        }
        // Keep modal open for retry
        throw new Error(response?.error || response?.message || 'Delete local folder failed');
    }

    const openCalendarModal = () => {
        if (writableCalendars(calendars).length === 0) {
            showError('No writable calendars available');
            return;
        }
        openModal('calendarEvent');
    }


    // Mobile
    const toggleMobileSidebar = () => {
        setIsSidebarExpandedMobile(!isSidebarExpandedMobile);
    }

    return (
        <>
            {!isMobile && (
                <div className={`single-navbar-collapse-sec ${isSidebarExpandedMobile ? '' : 'single-navbar-collapse-sec-mobile'}`} id="draggable-section">
                    <div className="nav-collepse-btn ">
                        <button
                            className="btn hover-link nav-collepse-button"
                            type="button"
                            onClick={toggleSidebar}
                        >
                            <InteractiveIcon
                                defaultIcon={navCollapseIcon}
                                hoverIcon={isSidebarOpen ? navCollapseIconHover : navExpandIconHover}
                                activeIcon=""  
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image"
                                renderAs="img" 
                                tooltip=""
                            />
                        </button>

                        {/* moblie */}
                        <button
                            className="btn hover-link nav-collepse-button-mobile"
                            type="button" onClick={toggleMobileSidebar}
                        >
                            <InteractiveIcon
                                defaultIcon={isSidebarExpandedMobile ? navCollapseIconHover : menuIcon}
                                activeIcon=""
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image"
                                renderAs="img"
                                tooltip=""
                            />
                        </button>
                    </div>
                </div>
            )}
            <div className="side-bae-part-1">
                {/* START:: Brand-box */}
                <div className="Brand-box d-flex align-items-center justify-content-center">
                    <a href="#" className="Brand-logo">
                        {isSidebarOpen ? (
                            <img
                                src={mailBoxLogoImage}
                                alt="Mailspot Logo"
                                className="Brand-logo-full"
                                width={130}
                                height={32}
                            />
                        ) : (
                            <img
                                src={mailBoxLogo40}
                                alt="Mailspot Logo Small"
                                className="Brand-logo-collepse"
                                width={40}
                                height={40}
                            />
                        )}
                    </a>
                </div>
                {/* END:: Brand-box */}

                {/* START:: Compose box — left sidebar for ≥575px; FAB handles <575 */}
                <div className="compose-box" id="composeBoxSection" style={{ display: isMobile ? 'none' : '' }}>
                    {!isCalendar ?
                        (<a
                            onClick={openComposeModal}
                            id="composeEmailBtn"
                            className="compose-btn tooltips-ds"
                            // {...(
                            //     isSidebarOpen
                            //         ? {}
                            //         : {
                            //             "data-tooltip-id": "my-tooltip",
                            //             "data-tooltip-content": "Compose",
                            //             "data-tooltip-place": "top"
                            //         })
                            // }
                            data-tooltip-id="my-tooltip"
                            data-tooltip-content={isSidebarOpen ? "Alt + C" : "Compose"}
                            data-tooltip-place="top"
                        >
                            <img
                                src={composeIcon}
                                alt="Compose"
                                className="me-2"

                            />
                            <span className="compose-btn-collepse">Compose</span>
                        </a>) : (
                            <a
                                onClick={openCalendarModal}
                                id="createEventBtn"
                                className="compose-btn event-btn"
                                {...(
                                    isSidebarOpen
                                        ? {}
                                        : {
                                            "data-tooltip-id": "my-tooltip",
                                            "data-tooltip-content": "Create Event",
                                            "data-tooltip-place": "top"
                                        })
                                }
                            >
                                <img
                                    src={eventIcon}
                                    alt="Compose"
                                    className="me-2"

                                />
                                <span className="compose-btn-collepse">Create Event</span>
                            </a>
                        )}
                </div>
                {/* END:: Compose box */}
            </div>

            <nav id="navbarList" className={`nav-custom-scroll-wrapper ${isMobile ? (isSidebarExpandedMobile ? '' : 'nav-collepse expanded-nav')
                : (isSidebarOpen ? '' : 'nav-collepse expanded-nav')}`}>
                <div className="nav-custom-scroll-content" ref={scrollRef}>
                    <div ref={fadeTopRef} className="nav-custom-scroll-fade-top" style={{ opacity: 0 }} />
                    <ul id="sidebarMainMenu" className="left-side-manu-link-list">
                        {showSidebarSkeleton && <SidebarSkeletonLoader count={7} />}
                        {sidebarState.boxes.length > 0 && (
                            <SidebarItem
                                items={sidebarItems.filter(item => item.category === 'boxes')}
                                boxCounts={sidebarState.boxCounts}
                                activeBoxId={sidebarActiveBoxId}
                                keyboardFocusId={keyboardFocusId}
                                onChangeBox={changeBox}
                            />
                        )}
                    </ul>

                    {!showSidebarSkeleton && (
                    <div className="sidebar-folder-sections">
                        <CustomFolderSection
                            folders={customFolders.map(item => ({
                                id: item.id,
                                name: item.label,
                                color: item.color,
                                icon: item.icon,
                                value: item.boxName,
                                depth: item.depth,
                            }))}
                            activeBoxId={sidebarActiveBoxId}
                            keyboardFocusId={keyboardFocusId}
                            onChangeBox={(boxName) => {
                                const item = sidebarItems.find(si => si.boxName === boxName);
                                if (item) {
                                    changeBox(boxName, item.id, item.label);
                                }
                            }}
                            onEditFolder={(boxId) => {
                                handleEditFolder(boxId);
                            }}
                            onDeleteFolder={(boxId, folderName) => {
                                handleDeleteFolder(boxId, folderName);
                            }}
                            onCreateFolder={openCreateFolderModal}
                            onRefreshFolders={handleRefreshFolders}
                            isRefreshingFolders={isRefreshingFolders}
                        />

                        {aiFeaturesEnabled && (
                            <CustomFolderSection
                                sectionId="aiLabelSection"
                                sectionTitle="AI Labels"
                                showRefresh={false}
                                createTooltip="Add Label"
                                iconVariant="label"
                                folders={aiLabelFolders}
                                activeBoxId={sidebarActiveBoxId}
                                keyboardFocusId={keyboardFocusId}
                                onChangeBox={handleSelectAiLabel}
                                onEditFolder={handleEditAiLabel}
                                onDeleteFolder={handleDeleteAiLabel}
                                onCreateFolder={openCreateAiLabelModal}
                            />
                        )}

                        <CustomFolderSection
                            sectionId="localFolderSection"
                            sectionTitle="Archived Mail"
                            showRefresh={false}
                            createTooltip="Add Local Folder"
                            folders={localFolders.map(item => ({
                                id: item.id,
                                name: item.label,
                                color: item.color || '#49BA14',
                                icon: item.icon,
                                value: item.boxName,
                                depth: 0,
                            }))}

                            activeBoxId={sidebarActiveBoxId}
                            keyboardFocusId={keyboardFocusId}
                            onChangeBox={(nextBoxName) => {
                                const item = sidebarItems.find(si => si.boxName === nextBoxName);
                                if (item) {
                                    changeBox(nextBoxName, item.id, item.label);
                                }
                            }}
                            onEditFolder={(boxId) => {
                                handleEditLocalFolder(boxId);
                            }}
                            onDeleteFolder={(boxId, folderName) => {
                                handleDeleteLocalFolder(boxId, folderName);
                            }}
                            onCreateFolder={openCreateLocalFolderModal}
                        />
                    </div>
                    )}

                    {/* Other Menu Items */}
                    {showSidebarSkeleton && (
                        <ul className="left-side-manu-link-list left-side-manu-link-list-last-ul">
                            <SidebarSkeletonLoader count={3} />
                        </ul>
                    )}
                    {sidebarState.otherMenu.length > 0 && (
                        <ul id="sidebarOtherMenu" className="left-side-manu-link-list left-side-manu-link-list-last-ul">
                            <SidebarItem
                                items={sidebarItems.filter(item => item.category === 'otherMenu')}
                                boxCounts={sidebarState.boxCounts}
                                activeBoxId={sidebarActiveBoxId}
                                keyboardFocusId={keyboardFocusId}
                                onChangeBox={changeBox}
                            />
                        </ul>
                    )}                              
                    <div ref={fadeBottomRef} className="nav-custom-scroll-fade-bottom" style={{ opacity: 0 }} />
                </div>
                <div className="nav-custom-scroll-scrollbar" ref={sidebarSectionScrollbarRef}>
                    <div className="nav-custom-scroll-handle" ref={handleRef}></div>
                </div>
            </nav>
        </>
    );
};                                               
                                                  
export default LeftPanel;