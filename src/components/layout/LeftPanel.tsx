import mailBoxLogoImage from '@images/mailspot-login-logo.svg';
import mailBoxLogo40 from '@images/mail-spot-40-logo.svg';
import composeIcon from '@images/Compose-icon.svg';
import navCollapseIcon from '@images/nav-collepse-icon.svg';
import navExpandIconHover from '@images/nav-collepse-icon-hover.svg';
import navCollapseIconHover from "@images/nav-collepse-icon-hover-2.svg";
import menuIcon from "@images/menu-icon.svg";
import { useCallback, useEffect, useMemo, useState } from 'react';
import SidebarItem from '../../features/emails/SidebarItem';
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
import eventIcon from '@images/calendar-event-icon-white.svg';
import { useScreen } from '@context/ScreenContext';
import { writableCalendars } from '@utils/calendarPermissionUtil';

const AI_LABEL_DEFAULT_COLOR = '#FF8A00';


type SidebarNavItem = { id: string; boxName: string; label: string };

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
        setEmailDetailSelected,
        setActiveEmailMessageId,
        allSearchResult,
        setAllSearchResult,
        setSidebarStateFromAPI,
        refreshSidebarFolders,
        clearMailSearch,
        userPermissions } = useMailData();
    const { setToolbarState, openModal, closeModal, activeModals, isMailListOpen, setIsMailListOpen, isSidebarOpen, setIsSidebarOpen, isSidebarExpandedMobile, setIsSidebarExpandedMobile, activeBoxId, setActiveBoxId } = useMailUI();
    const { fetchContacts } = useContacts();
    const { isMobile } = useScreen();
    const { activeAccountId } = useAccount();
    const [isRefreshingFolders, setIsRefreshingFolders] = useState(false);
    const [aiLabels, setAiLabels] = useState<AiLabel[]>([]);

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
    }, [aiFeaturesEnabled, activeAccountId]);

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
                        {sidebarState.boxes.length > 0 && (
                            <SidebarItem
                                items={sidebarItems.filter(item => item.category === 'boxes')}
                                boxCounts={sidebarState.boxCounts}
                                activeBoxId={sidebarActiveBoxId}
                                onChangeBox={changeBox}
                            />
                        )}
                    </ul>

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

                    {/* Other Menu Items */}
                    {sidebarState.otherMenu.length > 0 && (
                        <ul id="sidebarOtherMenu" className="left-side-manu-link-list left-side-manu-link-list-last-ul">
                            <SidebarItem
                                items={sidebarItems.filter(item => item.category === 'otherMenu')}
                                boxCounts={sidebarState.boxCounts}
                                activeBoxId={sidebarActiveBoxId}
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