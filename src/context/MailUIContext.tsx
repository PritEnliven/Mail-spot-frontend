import type { Email } from '@models/Email';
import type { ModalClosePayload } from '@models/ModalClosePayload';
import type { ModalType } from '@models/ModalType';
import { useScreen } from '@context/ScreenContext';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

interface ToolbarState {
    showBack: boolean;
    showSelectAll: boolean;
    showRefresh: boolean;
    showDelete: boolean;
    showMarkAsRead: boolean;
    showMarkAsUnread: boolean;
    showMove: boolean;
}


export interface ActiveModal {
    id: string;
    type: ModalType;
    props?: any;
    onSuccess?: () => void;
    onError?: () => void;
    onCancel?: () => void;
    onClose?: (payload: ModalClosePayload) => void;
}

function collectGroupKeys(emails: Email[]): Set<string> {
    const keys = new Set<string>();
    for (const email of emails) {
        if (!email?.isGroupStart) continue;
        const key = email.groupKey || email.groupLabel || '';
        if (key) keys.add(key);
    }
    return keys;
}

interface MailUIType {
    toolbarState: ToolbarState;
    isLoading: boolean;
    activeModals: ActiveModal[];
    activeEmailMessageId: string | null;
    setIsLoading: (loading: boolean) => void;
    setToolbarState: (state: Partial<ToolbarState> | null) => void;
    openModal: (type: ModalType, props?: any) => string;
    closeModal: (id?: string) => void;
    isSidebarOpen: boolean;
    setIsSidebarOpen: (open: boolean) => void;
    isMailListOpen: boolean;
    setIsMailListOpen: (open: boolean) => void;
    isComposeExpanded: boolean;
    setIsComposeExpanded: (open: boolean) => void;
    isSidebarExpandedMobile: boolean;
    setIsSidebarExpandedMobile: (open: boolean) => void;
    isFilterPanelOpen: boolean;
    setIsFilterPanelOpen: (open: boolean) => void;
    isAiChatOpen: boolean;
    setIsAiChatOpen: (open: boolean) => void;
    /** Browse highlight in the mail list (End/Home); open on Enter. */
    emailListKeyboardFocusId: string | null;
    setEmailListKeyboardFocusId: (messageId: string | null) => void;
    /**
     * Sticky: true after End/Right enters the mail list, false after Home/Left
     * returns to the sidebar. Survives Enter opening a mail.
     */
    isEmailListKeyboardActive: boolean;
    setIsEmailListKeyboardActive: (active: boolean) => void;
    /** Browse highlight in the left sidebar (Home returns here from the mail list). */
    sidebarKeyboardFocusId: string | null;
    setSidebarKeyboardFocusId: (boxId: string | null) => void;
    /** Leave mail-list keyboard mode and hover Inbox in the sidebar. */
    returnKeyboardFocusToSidebar: () => void;
    /** LeftPanel registers the Inbox item id so Left always lands on Inbox. */
    setSidebarHomeBoxId: (boxId: string | null) => void;
    activeBoxId: string;
    setActiveBoxId: (boxId: string) => void;
    collapsedGroups: Set<string>;
    areAllMailGroupsCollapsed: boolean;
    toggleMailGroup: (groupKey: string) => void;
    expandAllMailGroups: () => void;
    collapseAllMailGroups: () => void;
    toggleAllMailGroups: () => void;
    resetCollapsedMailGroups: () => void;
}

interface MailUIProviderProps {
    children: ReactNode;
    emails: Email[];
    selectedEmails: Set<string>;
    activeEmailMessageId: string | null;
}

const REMOUNT_ON_REOPEN_MODALS: ModalType[] = ['calendarEvent', 'forwardIt', 'calendarForm', 'shareCalendar'];

const MailUIContext = createContext<MailUIType | undefined>(undefined);

export const useMailUI = () => {
    const ctx = useContext(MailUIContext);
    if (!ctx) throw new Error('useMailUI must be used inside MailUIProvider');
    return ctx;
};

export const MailUIProvider = ({ children, emails, selectedEmails, activeEmailMessageId }: MailUIProviderProps) => {
    const { isDesktop } = useScreen();
    const [isLoading, setIsLoading] = useState(false);
    const [activeModals, setActiveModals] = useState<ActiveModal[]>([]);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isMailListOpen, setIsMailListOpen] = useState(true);
    const [customToolbarState, setCustomToolbarState] = useState<ToolbarState | null>(null);
    const [isComposeExpanded, setIsComposeExpanded] = useState(false);
    const [isSidebarExpandedMobile, setIsSidebarExpandedMobile] = useState(false);
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [isAiChatOpen, setIsAiChatOpen] = useState(false);
    const [emailListKeyboardFocusId, setEmailListKeyboardFocusId] = useState<string | null>(null);
    const [isEmailListKeyboardActive, setIsEmailListKeyboardActive] = useState(false);
    const [sidebarKeyboardFocusId, setSidebarKeyboardFocusId] = useState<string | null>(null);
    const [activeBoxId, setActiveBoxId] = useState<string>('box-li-0');
    const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set());

    // Inbox item id from LeftPanel — Left from the mail list always returns here.
    const sidebarHomeBoxIdRef = useRef<string | null>(null);
    const setSidebarHomeBoxId = useCallback((boxId: string | null) => {
        sidebarHomeBoxIdRef.current = boxId;
    }, []);

    const returnKeyboardFocusToSidebar = useCallback(() => {
        const boxId = sidebarHomeBoxIdRef.current || activeBoxId || null;
        setEmailListKeyboardFocusId(null);
        setIsEmailListKeyboardActive(false);
        // Clear first so React always commits a visible hover when re-applying the same id.
        setSidebarKeyboardFocusId(null);
        window.setTimeout(() => {
            setSidebarKeyboardFocusId(boxId);
            document
                .querySelector<HTMLElement>('#navbarList .m-link.is-keyboard-focus')
                ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }, 0);
    }, [activeBoxId]);

    // Add this effect to reset customToolbarState when selection changes
    useEffect(() => {
        setCustomToolbarState(null);
    }, [selectedEmails, activeEmailMessageId]);

    const toggleMailGroup = useCallback((groupKey: string) => {
        setCollapsedGroups((prev) => {
            const next = new Set(prev);
            if (next.has(groupKey)) {
                next.delete(groupKey);
            } else {
                next.add(groupKey);
            }
            return next;
        });
    }, []);

    const groupKeys = useMemo(() => collectGroupKeys(emails), [emails]);

    const areAllMailGroupsCollapsed = useMemo(() => {
        if (groupKeys.size === 0) return false;
        for (const key of groupKeys) {
            if (!collapsedGroups.has(key)) return false;
        }
        return true;
    }, [collapsedGroups, groupKeys]);

    const expandAllMailGroups = useCallback(() => {
        setCollapsedGroups(new Set());
    }, []);

    const collapseAllMailGroups = useCallback(() => {
        setCollapsedGroups(new Set(groupKeys));
    }, [groupKeys]);

    const toggleAllMailGroups = useCallback(() => {
        setCollapsedGroups((prev) => {
            if (groupKeys.size === 0) return prev;
            let allCollapsed = true;
            for (const key of groupKeys) {
                if (!prev.has(key)) {
                    allCollapsed = false;
                    break;
                }
            }
            return allCollapsed ? new Set() : new Set(groupKeys);
        });
    }, [groupKeys]);

    const resetCollapsedMailGroups = useCallback(() => {
        setCollapsedGroups(new Set());
    }, []);

    // Derived toolbar state - computes the default state based on selection
    const derivedToolbarState = useMemo(() => {
        // If no emails selected, show only refresh
        if (selectedEmails.size === 0 && !activeEmailMessageId) {
            return {
                showBack: !isMailListOpen,
                showSelectAll: true,
                showRefresh: true,
                showDelete: false,
                showMarkAsRead: false,
                showMarkAsUnread: false,
                showMove: false,
            };
        }

        // Open email with no checkbox selection.
        // Desktop: hide Mark as Read/Unread (row actions cover it; avoids global toggle flip).
        // <=992: show it from the open email's isSeen (detail view has no row actions).
        if (activeEmailMessageId && selectedEmails.size === 0) {
            const activeEmail = emails.find(email => email.messageId === activeEmailMessageId);
            const isRead = !!activeEmail?.isSeen;

            return {
                showBack: !isMailListOpen,
                showSelectAll: isDesktop,
                showRefresh: true,
                showDelete: true,
                showMarkAsRead: !isDesktop && !isRead,
                showMarkAsUnread: !isDesktop && isRead,
                showMove: true,
            };
        }

        // Mark as Read/Unread from checkbox selection (all breakpoints)
        if (selectedEmails.size > 0) {
            const selectedEmailsData = emails.filter(email => selectedEmails.has(email.messageId));
            const hasReadEmails = selectedEmailsData.some(email => email.isSeen);
            const hasUnreadEmails = selectedEmailsData.some(email => !email.isSeen);

            return {
                showBack: !isMailListOpen,
                showSelectAll: true,
                showRefresh: true,
                showDelete: true,
                showMarkAsRead: hasUnreadEmails,
                showMarkAsUnread: hasReadEmails && !hasUnreadEmails,
                showMove: selectedEmails.size > 0,
            };
        }

        // Default state
        return {
            showBack: !isMailListOpen,
            showSelectAll: true,
            showRefresh: true,
            showDelete: false,
            showMarkAsRead: false,
            showMarkAsUnread: false,
            showMove: false,
        };
    }, [emails, selectedEmails, activeEmailMessageId, isMailListOpen, isDesktop]);

    const toolbarState = customToolbarState || derivedToolbarState;

    const setToolbarState = (state: Partial<ToolbarState> | null) => {
        if (state === null) {
            setCustomToolbarState(null);
        } 
        else {
            setCustomToolbarState(prev => ({
                ...(prev || derivedToolbarState),
                ...state
            }));
        }
    };

    const openModal = (type: ModalType, props?: any) => {
        const modalId = `modal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        setActiveModals(prev => {
            // Re-opening must remount these so a previous payload can't leak into a fresh modal
            if (REMOUNT_ON_REOPEN_MODALS.includes(type)) {
                return [...prev.filter(modal => modal.type !== type), { id: modalId, type, props }];
            }

            const existingModalIndex = prev.findIndex(modal => modal.type === type);

            // if (existingModalIndex >= 0) {
            //     const updatedModals = [...prev];
            //     const existingModal = updatedModals[existingModalIndex];
            //     existingModal.props = props;
            //     updatedModals.splice(existingModalIndex, 1);
            //     return [...updatedModals, existingModal];
            // }

            if (existingModalIndex >= 0) {
                // Only update props of the existing modal in-place, don't reorder
                return prev.map((modal, index) =>
                    index === existingModalIndex
                        ? { ...modal, props }
                        : modal
                );
            }

            return [...prev, { id: modalId, type, props}];
        });
        return modalId;
    };

    const closeModal = (id?: string) => {
        setActiveModals(prev => {
            if (!id) {
                return prev.slice(0, -1);
            }
            return prev.filter(modal => modal.id !== id);
        });
    };


    const value = {
        toolbarState,
        isLoading,
        activeModals,
        activeEmailMessageId,
        setIsLoading,
        setToolbarState,
        openModal,
        closeModal,
        isSidebarOpen,
        setIsSidebarOpen,
        isMailListOpen,
        setIsMailListOpen,
        isComposeExpanded,
        setIsComposeExpanded,
        isSidebarExpandedMobile,
        setIsSidebarExpandedMobile,
        isFilterPanelOpen,
        setIsFilterPanelOpen,
        isAiChatOpen,
        setIsAiChatOpen,
        emailListKeyboardFocusId,
        setEmailListKeyboardFocusId,
        isEmailListKeyboardActive,
        setIsEmailListKeyboardActive,
        sidebarKeyboardFocusId,
        setSidebarKeyboardFocusId,
        returnKeyboardFocusToSidebar,
        setSidebarHomeBoxId,
        activeBoxId,
        setActiveBoxId,
        collapsedGroups,
        areAllMailGroupsCollapsed,
        toggleMailGroup,
        expandAllMailGroups,
        collapseAllMailGroups,
        toggleAllMailGroups,
        resetCollapsedMailGroups,
    };

    return (
        <MailUIContext.Provider value={value}>
            {children}
        </MailUIContext.Provider>
    );
};
