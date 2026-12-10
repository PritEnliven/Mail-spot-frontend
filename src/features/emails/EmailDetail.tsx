import InteractiveIcon from "@components/ui/InteractiveIcon";
import AiLabelChip from "@components/ui/email/AiLabelChip";
import CopyEmail from "@components/ui/email/CopyEmail";
import EmailBody from "@components/ui/email/EmailBody";
import EmailDetailAttachmentPreview from "@components/ui/email/EmailDetailAttachmentPreview";
import EmailRecipientList from "@components/ui/email/EmailRecipientList";
import { getDisplayReplyTo } from "@utils/replyToUtil";
import EmailSendInformation from "@components/ui/email/EmailSendInformationRespon";
import { showError, showOutboundSendFailedToast, showSuccess } from "@components/ui/toast/toastNotification";
import { unlabelEmail } from "@services/aiService/aiLabelService";
import { normalizeAiLabelNames, removeAiLabelFromList } from "@utils/aiLabelUtil";
import { dispatchOpenAccountReauth } from "@services/accounts/accountService";
import { useAccount } from "@context/AccountContext";
import { useScreen } from "@context/ScreenContext";
import { useAttachmentDownload } from "@hooks/useAttachmentDownload";
import { useHorizontalScrollbar } from "@hooks/useHorizontalScrollbar";
import { useReplyForward } from "@hooks/useReplyForward";
import replyIconHover from "@images/arrow-uturn-left-icon-hover.svg";
import replyIcon from "@images/arrow-uturn-left-icon.svg";
import forwardIconHover from "@images/arrow-uturn-right-icon-hover.svg";
import forwardIcon from "@images/arrow-uturn-right-icon.svg";
import closeIconHover from "@images/close-icon-hover.svg";
import closeIcon from "@images/close-icon.svg";
import editIconHover from '@images/edit2-icon-hover.svg';
import editIcon from '@images/edit2-icon.svg';
import replyAllIconHover from "@images/reply-all-icon-hover.svg";
import replyAllIcon from "@images/reply-all-icon.svg";
import chevronDownIcon from '@images/chevron-down-icon.svg';
import chevronDownIconHover from '@images/chevron-down-icon-hover.svg';
import chevronUpIcon from "@images/chevron-up-icon.svg";
import chevronUpIconHover from "@images/chevron-up-icon-hover.svg";
import type { Email } from "@models/Email";
import type { PendingReply } from "@models/PendingReply";
import type { Response } from "@models/Response";
import { cancelScheduledEmail, getScheduleEmail } from "@services/scheduleEmail/scheduleEmailService";
import { getAllThreadEmails } from "@services/threadEmail/threadEmailService";
import { formatDate, TimeFormat } from "@utils/dateUtil";
import { getEmailPreviewText, isAiLabelBoxName, verifyBoxName } from "@utils/emailUtil";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useMailData, useMailUI } from '../../context/index';
import { HighlightText } from "@components/ui/HighlightText";
import { useSocketEvent } from "@hooks/useSocket";
import { useSettings } from "@context/SettingsContext";
import scheduledIcon from "@images/scheduled-icon.svg"
import CalendarInviteCard from "@components/ui/calendar/CalendarInviteCard";
import { canRenderCalendarInviteCard } from "@utils/calendarInviteUtil";
import {
    reapplyEmailDetailActionFocus,
    registerOpenFirstThreadEmailHandler,
} from "@utils/emailDetailActionKeyboardUtil";

// Lazy loaded components
const ThreadEmailItem = lazy(() => import("@components/ui/threadEmail/ThreadEmailItem"));
const ReplyForwardComposer = lazy(() => import("@components/ui/ReplyForwardComposer"));
const PendingThreadEmailItem = lazy(() => import("@components/ui/threadEmail/PendingThreadEmailItem"));
const ThreadExpandDivider = lazy(() => import("@components/ui/threadEmail/ThreadExpandDivider"));

export interface RelativeDate {
    isOld: boolean;
    value: string;
}

export interface CustomBox {
    key: string;
    value: string;
}

interface Props {
    email: Email;
}

const EmailDetail = ({ email }: Props) => {
    const { downloadAttachments } = useAttachmentDownload();
    const { openModal } = useMailUI();
    const {
        emails,
        setEmails,
        emailDetailSelected,
        setEmailDetailSelected,
        pagination,
        setPagination,
        setActiveEmailMessageId,
        boxName,
        updateBoxCount,
        searchTerm,
        allSearchResult,
        userPermissions,
    } = useMailData()
    const { replyForwardState, openReplyForward, closeReplyForward } = useReplyForward();
    const { contentRef, scrollbarRef, thumbRef } = useHorizontalScrollbar()
    const [threadEmails, setThreadEmails] = useState<any[]>([]);
    const [pendingReplies, setPendingReplies] = useState<PendingReply[]>([]);
    const [isThreadExpanded, setIsThreadExpanded] = useState(false);
    // Collapse immediately when opening a known multi-message thread so the root
    // body never flashes open before fetch-threadEmails finishes.
    const [isRootOpen, setIsRootOpen] = useState(() => !((email.threadCount ?? 0) > 1));
    const [autoOpenMessageId, setAutoOpenMessageId] = useState<string | null>(null);
    const prevAutoOpenRef = useRef<string | null>(null);
    /** End-key asked to keep the first/root message open (skip auto-open newest). */
    const keyboardRootOpenRef = useRef(false);
    const { settings } = useSettings();
    const { isDesktop } = useScreen();
    const { linkedAccounts, primaryAccount, activeAccountId } = useAccount();
    const [isCcBccExpanded, setIsCcBccExpanded] = useState(false);
    const [toVisibleInfo, setToVisibleInfo] = useState({ visible: 0, total: 0 });

    const hasCc = email.cc?.length > 0;
    const hasBcc = email.bcc?.length > 0;
    const hasMore = hasCc || hasBcc;
    const toCount = email.to?.length ?? 0;
    const hasHiddenTo = toVisibleInfo.total > toVisibleInfo.visible;
    const toReserveWidth = !isCcBccExpanded && (hasMore || toCount > 1) ? 32 : 0;
    const showToToggle = isCcBccExpanded
        ? !hasCc && !hasBcc
        : (hasMore || hasHiddenTo);

    const toggleCcBcc = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsCcBccExpanded(prev => !prev);
    };

    // Keep End-key action hover after React recreates the reply/forward anchors.
    useLayoutEffect(() => {
        reapplyEmailDetailActionFocus();
    });

    const ToggleChevronButton = () => (
        <button
            type="button"
            className={`btn-new toggle-recipients-btn flex-shrink-0 ${isCcBccExpanded ? 'is-expanded' : ''}`}
            onClick={toggleCcBcc}
            aria-label={isCcBccExpanded ? "Hide recipients" : "Show more recipients"}
        >
            <InteractiveIcon
                defaultIcon={isCcBccExpanded ? chevronUpIcon : chevronDownIcon}
                hoverIcon={isCcBccExpanded ? chevronUpIconHover : chevronDownIconHover}
                className="interactive-icon hover-image"
                tooltip=""
            />
        </button>
    );

    const fromAddr = email.from?.[0];
    const fromEmail = fromAddr?.email || "";
    const fromName = fromAddr?.name || fromEmail.split("@")[0] || fromEmail;
    const initial = fromName.charAt(0).toUpperCase();

    const emailDate = formatDate(email.date, TimeFormat.EMAIL_DETAIL_DATE);
    const highlightTerm = email.isSearchEmail || allSearchResult ? searchTerm : "";
    const aiLabelNames = normalizeAiLabelNames(email.aiLabels);
    const canRemoveAiLabel = Boolean(userPermissions?.aiFeatures && email.messageId);

    const handleRemoveAiLabel = useCallback(async (labelName: string) => {
        if (!email.messageId) return;
        const response = await unlabelEmail({
            messageId: email.messageId,
            label: labelName,
        });
        if (response?.statusCode !== 200) {
            showError(response?.message || 'Failed to remove label');
            return;
        }

        const nextLabels = removeAiLabelFromList(email.aiLabels, labelName);
        const viewingAiLabelFolder = isAiLabelBoxName(boxName);

        setEmails((prev) => {
            if (viewingAiLabelFolder) {
                return prev.filter((row) => row.messageId !== email.messageId);
            }
            return prev.map((row) =>
                row.messageId === email.messageId ? { ...row, aiLabels: nextLabels } : row
            );
        });

        if (emailDetailSelected?.messageId === email.messageId) {
            if (viewingAiLabelFolder) {
                setEmailDetailSelected(null);
                setActiveEmailMessageId(null);
            } else {
                setEmailDetailSelected({
                    ...emailDetailSelected,
                    aiLabels: nextLabels,
                });
            }
        }
    }, [
        boxName,
        email.aiLabels,
        email.messageId,
        emailDetailSelected,
        setActiveEmailMessageId,
        setEmailDetailSelected,
        setEmails,
    ]);

    const openAttachment = (customFileName: string, filename: string) => {
        downloadAttachments('single', customFileName, filename, email.messageId);
    };

    const isScheduleBox = useMemo(() => verifyBoxName(boxName, 'scheduled'), [boxName]);

    // Keep a live ref so loadThreadEmails stays stable when we promote the root
    // (messageId changes) and does not retrigger the fetch effect.
    const emailRef = useRef(email);
    emailRef.current = email;

    const lastThreadFetchRef = useRef<{ threadId: string; threadCount: number } | null>(null);

    const loadThreadEmails = useCallback(async () => {
        const current = emailRef.current;
        try {
            const response = await getAllThreadEmails({
                messageId: current.messageId,
                threadId: current.threadId
            });
            const siblings = response.data.threadEmails || [];

            // Keep get-single-email result as the root/first message.
            // Only append other thread messages below it (oldest → newest).
            // Re-sorting the opened email into the sibling list was demoting the
            // root to near the end when dates disagreed across the two APIs.
            const byId = new Map<string, any>();
            for (const item of siblings) {
                if (item?.messageId && item.messageId !== current.messageId) {
                    byId.set(item.messageId, item);
                }
            }
            const rest = [...byId.values()].sort(
                (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
            );

            const nextCount = rest.length + 1;
            lastThreadFetchRef.current = {
                threadId: current.threadId,
                threadCount: nextCount,
            };

            // Keep the opened get-single-email message as root; only refresh count.
            if ((current.threadCount ?? 0) !== nextCount) {
                setEmailDetailSelected({
                    ...current,
                    threadCount: nextCount,
                    isSearchEmail: current.isSearchEmail,
                });
            }

            setThreadEmails(rest);
            setPendingReplies([]);
        } catch (error) {
            console.error('Error loading thread emails:', error);
        }
    }, [setEmailDetailSelected]);

    const listThreadCount = emails.find(e => e.threadId === email.threadId)?.threadCount ?? 0;
    const expectedThreadCount = Math.max(
        email.threadCount ?? 0,
        emailDetailSelected?.threadCount ?? 0,
        listThreadCount
    );
    const isExcludedThreadBox = verifyBoxName(boxName, 'schedule') || verifyBoxName(boxName, 'trash');
    // Known multi-message thread (from list/detail count) — used to avoid opening the
    // root body before siblings arrive, which caused an open→close UI flash.
    const expectsThreadReplies = expectedThreadCount > 1
        && !isExcludedThreadBox
        && !emailDetailSelected?.isSearchEmail
        && settings.threadView;

    // End from the mail list → expand the first (root) thread email so its action buttons exist.
    // Must sit below expectsThreadReplies / threadEmails declarations (avoids TDZ crash on open).
    useEffect(() => {
        registerOpenFirstThreadEmailHandler(() => {
            const isThread = expectsThreadReplies || threadEmails.length > 0;
            if (!isThread) return false;

            keyboardRootOpenRef.current = true;

            // Keep the auto-open effect from immediately re-opening the newest reply.
            const newestId = threadEmails[threadEmails.length - 1]?.messageId ?? null;
            if (newestId) prevAutoOpenRef.current = newestId;

            setAutoOpenMessageId(null);
            setIsRootOpen(true);
            setIsThreadExpanded(true);

            window.setTimeout(() => {
                document
                    .querySelector<HTMLElement>('#emailActionsBtn, #singleEmailPage')
                    ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            }, 0);
            return true;
        });

        return () => registerOpenFirstThreadEmailHandler(null);
    }, [expectsThreadReplies, threadEmails]);

    useEffect(() => {
        if (!expectsThreadReplies) {
            setThreadEmails([]);
            lastThreadFetchRef.current = null;
            return;
        }

        const threadCount = expectedThreadCount;
        const prev = lastThreadFetchRef.current;
        // Same thread + same count → skip (covers count-only updates after load)
        if (prev && prev.threadId === email.threadId && prev.threadCount === threadCount) {
            return;
        }

        lastThreadFetchRef.current = { threadId: email.threadId, threadCount };
        // Clear only when switching threads — avoids a blank flash on count bumps
        if (prev?.threadId !== email.threadId) {
            setThreadEmails([]);
        }
        loadThreadEmails();
    }, [loadThreadEmails, email.threadId, expectsThreadReplies, expectedThreadCount]);

    const handleCancelScheduleEmail = async (id: string) => {
        try {
            const response: Response = await cancelScheduledEmail({ id });
            if (response.statusCode === 200) {
                showSuccess("Schedule email canceld !!")
                const emailToDelete = emails.find(email => email.id === id);
                if (emailToDelete) {
                    updateBoxCount(boxName, -1, -1);
                    setEmails(prevEmails => prevEmails.filter(email => email.id !== id));
                    setEmailDetailSelected(null);
                    setActiveEmailMessageId(null);
                    if (pagination) {
                        setPagination({
                            ...pagination,
                            endCount: pagination.endCount - 1,
                            totalEmails: pagination.totalEmails - 1
                        });
                    }
                }
            }
        } catch (error) {
            showError("Error while cancel schedule email")
        }
    }

    const handleEmailReplyForward = () => {
        if (!boxName.toLocaleLowerCase().includes('schedule')) {
            setEmails(prevEmails =>
                prevEmails.map(e =>
                    e.messageId === email.messageId
                        ? { ...e, threadCount: (e.threadCount ?? 0) + 1 }
                        : e
                )
            );
            loadThreadEmails();
        }
    }

    // Optimistically append a pending row; skip thread refresh until socket confirms
    const handlePendingReply = useCallback((reply: PendingReply) => {
        if (!boxName.toLocaleLowerCase().includes('schedule')) {
            setEmails(prevEmails =>
                prevEmails.map(e =>
                    e.messageId === email.messageId
                        ? { ...e, threadCount: (e.threadCount ?? 0) + 1 }
                        : e
                )
            );
        }
        setPendingReplies(prev => [...prev, reply]);
    }, [boxName, email.messageId, setEmails]);

    const handleThreadEmailRemoved = useCallback((removedMessageId: string) => {
        setThreadEmails(prev => {
            const nextThreadEmails = prev.filter(e => e.messageId !== removedMessageId);
            const nextCount = nextThreadEmails.length + 1;

            setEmails(prevEmails =>
                prevEmails.map(e =>
                    e.threadId === email.threadId
                        ? { ...e, threadCount: nextCount }
                        : e
                )
            );

            return nextThreadEmails;
        });

        if (emailDetailSelected?.threadId === email.threadId) {
            setEmailDetailSelected({
                ...emailDetailSelected,
                threadCount: Math.max(1, (emailDetailSelected.threadCount ?? 1) - 1),
            });
        }
    }, [email.threadId, emailDetailSelected, setEmailDetailSelected, setEmails]);

    // Called by socket 'outboundReplySent' — flip row from pending → sent (light → full opacity)
    const clearPendingReply = useCallback((clientMessageId: string) => {
        setPendingReplies(prev =>
            prev.map(r =>
                r.clientMessageId === clientMessageId
                    ? { ...r, status: 'sent' as const }
                    : r
            )
        );
        loadThreadEmails();
    }, [loadThreadEmails]);

    // Called by socket 'outboundReplyFailed' — mark row as failed and show toast
    const markPendingReplyFailed = useCallback((
        clientMessageId: string,
        errorMessage?: string,
        permanent?: boolean,
        accountId?: string,
    ) => {
        setPendingReplies(prev =>
            prev.map(r =>
                r.clientMessageId === clientMessageId
                    ? { ...r, status: 'failed' as const, errorMessage: errorMessage || 'Send failed' }
                    : r
            )
        );
        const error = errorMessage?.trim() || 'Failed to send reply. Please try again.';
        const reauthAccountId = accountId || activeAccountId || undefined;
        const email =
            (reauthAccountId && primaryAccount?.id === reauthAccountId
                ? primaryAccount.email
                : linkedAccounts.find((a) => a.id === reauthAccountId)?.email) || undefined;

        showOutboundSendFailedToast({
            error,
            permanent: permanent === true,
            onReconnect: permanent
                ? () => dispatchOpenAccountReauth({ accountId: reauthAccountId || undefined, email })
                : undefined,
        });
    }, [activeAccountId, linkedAccounts, primaryAccount]);

    // Clear pending rows / collapse state when switching to a different thread
    useEffect(() => {
        setPendingReplies([]);
        setIsThreadExpanded(false);
        setIsCcBccExpanded(false);
        setAutoOpenMessageId(null);
        prevAutoOpenRef.current = null;
        keyboardRootOpenRef.current = false;
        // Collapse root immediately for known threads so the body never flashes open
        setIsRootOpen(!expectsThreadReplies);
    }, [email.threadId, expectsThreadReplies]);

    // Gmail-style collapse: with >4 messages show first + second-last + last only.
    // Main detail is always the first; threadEmails holds the rest (oldest → newest).
    const THREAD_COLLAPSE_THRESHOLD = 4;
    const totalThreadCount = 1 + threadEmails.length;
    const shouldCollapseThread = !isThreadExpanded && totalThreadCount > THREAD_COLLAPSE_THRESHOLD;
    const hiddenThreadCount = shouldCollapseThread ? totalThreadCount - 3 : 0;
    const visibleThreadEmails = useMemo(() => {
        if (!shouldCollapseThread) return threadEmails;
        // Keep only second-last and last of the full thread (= last 2 of threadEmails)
        return threadEmails.slice(-2);
    }, [shouldCollapseThread, threadEmails]);

    const hasThreadReplies = threadEmails.length > 0 || pendingReplies.length > 0;
    // While a thread is loading, treat root as collapsed so the full body doesn't flash
    const isRootExpanded = !expectsThreadReplies || isRootOpen;
    const canToggleRoot = expectsThreadReplies || hasThreadReplies;

    // In a thread, keep the root collapsed and expand only the newest reply
    // (including when a new reply arrives while this thread is open).
    useEffect(() => {
        if (threadEmails.length === 0) {
            if (prevAutoOpenRef.current !== null) {
                prevAutoOpenRef.current = null;
                setAutoOpenMessageId(null);
            }
            // Don't reopen root while we still expect thread siblings to load
            if (!expectsThreadReplies) {
                setIsRootOpen(true);
            }
            return;
        }

        const newest = threadEmails[threadEmails.length - 1];
        const nextId = newest?.messageId ?? null;

        if (prevAutoOpenRef.current !== nextId) {
            prevAutoOpenRef.current = nextId;
            // End-key flow keeps the first/root message open for action-button hover.
            if (keyboardRootOpenRef.current) {
                setAutoOpenMessageId(null);
                setIsRootOpen(true);
                return;
            }
            setAutoOpenMessageId(nextId);
            setIsRootOpen(false);
        }
    }, [threadEmails, expectsThreadReplies]);

    const toggleRootOpen = () => {
        if (!canToggleRoot) return;
        keyboardRootOpenRef.current = false;
        setIsRootOpen(prev => {
            if (prev) setIsCcBccExpanded(false);
            return !prev;
        });
    };

    // Socket: reply confirmed → resolve pending row
    useSocketEvent('outboundReplySent', (data: { clientMessageId: string }) => {
        clearPendingReply(data.clientMessageId);
    });

    // Socket: reply failed → mark pending row as failed (keep separate from outboundSendFailed)
    useSocketEvent(
        'outboundReplyFailed',
        (data: {
            clientMessageId: string;
            error?: string;
            permanent?: boolean;
            accountId?: string;
        }) => {
            markPendingReplyFailed(
                data.clientMessageId,
                data.error,
                data.permanent,
                data.accountId
            );
        }
    );

    // Socket: inbound reply for the currently open thread → append it live
    const handleInboundThreadReply = useCallback((payload: any) => {
        const replies: Email[] = Array.isArray(payload)
            ? payload
            : (payload?.emails ?? (payload ? [payload] : []));

        const matched = replies.find(
            e =>
                (e?.threadId && e.threadId === email.threadId) ||
                (e?.messageId && e.messageId === email.messageId)
        );
        if (!matched) return;

        // Prefer authoritative root-shaped threadCount; otherwise bump for reply-shaped.
        const current = emailDetailSelected ?? email;
        if (current.threadId === email.threadId || current.messageId === email.messageId) {
            const existingCount = current.threadCount ?? 1;
            const nextCount =
                typeof matched.threadCount === 'number' && matched.threadCount > existingCount
                    ? matched.threadCount
                    : existingCount + 1;
            setEmailDetailSelected({
                ...current,
                threadCount: nextCount,
            });
        }
        loadThreadEmails();
    }, [email, emailDetailSelected, setEmailDetailSelected, loadThreadEmails]);

    useSocketEvent('newEmail', handleInboundThreadReply);
    useSocketEvent('threadReply', handleInboundThreadReply);

    const handleEditScheduleEmail = async (id: string) => {
        try {
            const response: Response = await getScheduleEmail({ id });
            if (response.statusCode === 200) {
                const email = response.data;
                openModal('compose', {
                    emailData: {
                        _id: email._id,
                        to: email.to ?? [],
                        cc: email.cc ?? [],
                        bcc: email.bcc ?? [],
                        subject: email.subject ?? '',
                        body: email.body ?? '',
                        attachments: email.attachments ?? [],
                        scheduledTime: email.scheduledTime ?? null,
                        isScheduled: true,
                        isEditScheduleEmail: true
                    }
                })
            }
        } catch (error) {
            showError("Error while cancel schedule email")
        }
    }

    const displayReplyTo = getDisplayReplyTo(email);

    return (
        <div className="email-detail-section">
            {/* Header */}
            <div
                className="mail-details-header d-flex align-items-center justify-content-between"
                id="singleEmailPage"
                data-message-id={email.messageId}
                data-thread-id={email.threadId}
                data-uid={email.uid}
            >
                <div className="d-flex align-items-center mail-details-subject-row">
                    <h2 className="box-title" title={email.subject || "No Subject"}>
                        <HighlightText text={email.subject || "No Subject"} searchTerm={highlightTerm} />
                    </h2>
                    {aiLabelNames.length > 0 && (
                        <div className="mail-received-ai-labels mail-details-ai-labels">
                            {aiLabelNames.map((labelName) => (
                                <AiLabelChip
                                    key={labelName}
                                    labelName={labelName}
                                    className="mail-details-ai-label"
                                    onRemove={canRemoveAiLabel ? handleRemoveAiLabel : undefined}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {canRenderCalendarInviteCard(email.calendarInvite) && (
                <CalendarInviteCard email={email} />
            )}

            {/* mail-details-information-details-box */}
            {isDesktop ? (
                <div
                    className={`mail-message-send--information-details-box ${canToggleRoot ? 'thread-root-header' : ''}`}
                    role={canToggleRoot ? 'button' : undefined}
                    tabIndex={canToggleRoot ? 0 : undefined}
                    onClick={canToggleRoot ? toggleRootOpen : undefined}
                    onKeyDown={canToggleRoot ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleRootOpen();
                        }
                    } : undefined}
                >
                    <div className="d-block">
                        <div className="mail-details-information-details-box d-flex align-items-start justify-content-between">
                            <div className="d-flex align-items-center justify-content-between position-relative profile-main-box">
                                {isRootExpanded && (
                                    <span className="label-sm">From</span>
                                )}
                                <div className="d-flex align-items-center profile-section">
                                    <span className="mail-profile-label ms-0">
                                        {initial.charAt(0).toUpperCase()}
                                    </span>
                                    <div className="d-block">
                                        <span className="mail-profile-name d-block">
                                            <HighlightText text={fromName} searchTerm={highlightTerm} />
                                        </span>
                                        <span className="mail-profile-id d-block">
                                            <HighlightText text={fromEmail} searchTerm={highlightTerm} />
                                        </span>
                                    </div>
                                </div>
                                <div onClick={(e) => e.stopPropagation()}>
                                    <CopyEmail name={fromName} email={fromEmail} initial={initial} />
                                </div>
                            </div>

                            <span className="info-received-details d-block">
                                {emailDate}
                            </span>
                        </div>

                        <div className="d-flex align-items-end justify-content-between cc-bcc-to-info">
                            <div className="d-block" style={{ minWidth: 0, flex: 1 }}>
                                {/* To — only when root is expanded (or standalone) */}
                                {isRootExpanded && (
                                    <div className="mail-details-information-details-box d-flex align-items-start m-0" onClick={(e) => e.stopPropagation()}>
                                        <span className="label-sm flex-shrink-0">To</span>
                                        <div className="d-flex align-items-center flex-grow-1 tomail-list" style={{ minWidth: 0 }}>
                                            <EmailRecipientList
                                                emails={email.to}
                                                searchTerm={highlightTerm}
                                                reserveWidth={toReserveWidth}
                                                onVisibleCountChange={(visible, total) => setToVisibleInfo({ visible, total })}
                                                trailingElement={showToToggle ? <ToggleChevronButton /> : null}
                                                expanded={isCcBccExpanded}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Reply-To — whenever the email has one */}
                                {isRootExpanded && displayReplyTo.length > 0 && (
                                    <div className="mail-details-information-details-box d-flex align-items-start m-0" onClick={(e) => e.stopPropagation()}>
                                        <span className="label-sm flex-shrink-0">Reply-To</span>
                                        <div className="d-flex align-items-center flex-grow-1 tomail-list" style={{ minWidth: 0 }}>
                                            <EmailRecipientList
                                                emails={displayReplyTo}
                                                searchTerm={highlightTerm}
                                                showName
                                                expanded
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* CC */}
                                {isRootExpanded && isCcBccExpanded && (email.cc?.length ?? 0) > 0 && (
                                    <div className="mail-details-information-details-box d-flex align-items-start m-0" onClick={(e) => e.stopPropagation()}>
                                        <span className="label-sm flex-shrink-0">CC</span>
                                        <div className="d-flex align-items-center flex-grow-1 tomail-list" style={{ minWidth: 0 }}>
                                            <EmailRecipientList
                                                emails={email.cc}
                                                searchTerm={highlightTerm}
                                                reserveWidth={!hasBcc ? 32 : 0}
                                                trailingElement={!hasBcc ? <ToggleChevronButton /> : null}
                                                expanded
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* BCC */}
                                {isRootExpanded && isCcBccExpanded && (email.bcc?.length ?? 0) > 0 && (
                                    <div className="mail-details-information-details-box d-flex align-items-start m-0" onClick={(e) => e.stopPropagation()}>
                                        <span className="label-sm flex-shrink-0">BCC</span>
                                        <div className="d-flex align-items-center flex-grow-1 tomail-list" style={{ minWidth: 0 }}>
                                            <EmailRecipientList
                                                emails={email.bcc}
                                                searchTerm={highlightTerm}
                                                reserveWidth={32}
                                                trailingElement={<ToggleChevronButton />}
                                                expanded
                                            />
                                        </div>
                                    </div>
                                )}

                                {expectsThreadReplies && !isRootOpen && (
                                    <p className="shot-message-info-thread mb-0" style={{ display: "block" }}>
                                        {getEmailPreviewText(email)}
                                    </p>
                                )}
                            </div>
                            {/* Actions */}
                            {isRootExpanded && !isScheduleBox && (
                                <div className="application-btn-multi" id="emailActionsBtn" onClick={(e) => e.stopPropagation()}>
                                    <ul>
                                        <li>
                                            <a href="" className="hover-link icon-hover-effect" data-email-detail-action="reply" onClick={(e) => { e.preventDefault(); openReplyForward("reply", email, "replyForwardSection"); }}>
                                                <InteractiveIcon
                                                    defaultIcon={replyIcon}
                                                    hoverIcon={replyIconHover}
                                                    activeIcon=""
                                                    isActive={false}
                                                    alt=""
                                                    className="interactive-icon hover-image"
                                                    renderAs="img"
                                                    tooltip="Reply"
                                                />
                                            </a>
                                        </li>
                                        <li>
                                            <a href="" className="hover-link icon-hover-effect" data-email-detail-action="replyAll" onClick={(e) => { e.preventDefault(); openReplyForward("replyAll", email, "replyForwardSection"); }}>
                                                <InteractiveIcon
                                                    defaultIcon={replyAllIcon}
                                                    hoverIcon={replyAllIconHover}
                                                    activeIcon=""
                                                    isActive={false}
                                                    alt=""
                                                    className="interactive-icon hover-image"
                                                    renderAs="img"
                                                    tooltip="Reply All"
                                                />
                                            </a>
                                        </li>
                                        <li>
                                            <a href="" className="hover-link icon-hover-effect" data-email-detail-action="forward" onClick={(e) => { e.preventDefault(); openReplyForward("forward", email, "replyForwardSection"); }}>
                                                <InteractiveIcon
                                                    defaultIcon={forwardIcon}
                                                    hoverIcon={forwardIconHover}
                                                    activeIcon=""
                                                    isActive={false}
                                                    alt=""
                                                    className="interactive-icon hover-image"
                                                    renderAs="img"
                                                    tooltip="Forward"
                                                />
                                            </a>
                                        </li>
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                /* mail-details-information-details-box-mobile */
                (<EmailSendInformation
                    initial={initial}
                    fromName={fromName}
                    fromEmail={fromEmail}
                    isSchedule={!!isScheduleBox}
                    email={email}
                    searchTerm={highlightTerm}
                    onReplyForwardAction={(action) => openReplyForward(action as any, email, "replyForwardSection")}
                />)
            )}

            { /** Schedule info box */}

            {isScheduleBox && isRootExpanded && (
                <div className="schedule-info-box">
                    <div className="d-flex align-items-center ">
                        <img src={scheduledIcon} alt="" className="me-2" />
                        <div className="schedule-info-box-details">
                            <p className="m-0 me-1">Send scheduled for</p>
                            <span>{formatDate(email.date, TimeFormat.SCHEDULE_DATE)}</span>
                        </div>
                    </div>
                    <div className="d-flex align-items-center">
                        <a href="#" className="hover-link d-flex align-items-center me-2" onClick={() => handleEditScheduleEmail(email.id)}>
                            <InteractiveIcon
                                defaultIcon={editIcon}
                                hoverIcon={editIconHover}
                                activeIcon=""
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image"
                                renderAs="img"
                                tooltip="Edit"
                            />
                        </a>
                        <a href="#" className="hover-link d-flex align-items-center" onClick={() => handleCancelScheduleEmail(email.id)}>
                            <InteractiveIcon
                                defaultIcon={closeIcon}
                                hoverIcon={closeIconHover}
                                activeIcon=""
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image"
                                renderAs="img"
                                tooltip="Cancel send"
                            />
                        </a>
                    </div>
                </div>
            )}

            {/* Body */}
            {email.body && isRootExpanded && (
                <div className="mail-content-details-box" id="emailBodySection">
                    <div className="horizontal-scroll-container" >
                        {email.body && (
                            <div className="horizontal-scroll-content" ref={contentRef}>
                                <div>
                                    <EmailBody
                                        html={email.body}
                                        searchTerm={highlightTerm}
                                        attachments={email.attachments}
                                    />
                                </div>
                            </div>
                        )}
                        <div className="custom-horizontal-scrollbar-sticky-top" ref={scrollbarRef}>
                            <div className="custom-scrollbar-thumb-horizontal" ref={thumbRef}></div>
                        </div>
                    </div>
                </div>
            )}

            {/* Attachments */}
            {isRootExpanded && (
                <EmailDetailAttachmentPreview
                    attachments={email.attachments}
                    messageId={email.messageId}
                    remainingAttachments={email.remainingAttachments}
                    bodyHtml={email.body}
                    hideIcsAttachments={!!email.calendarInvite}
                    onDownloadAttachment={downloadAttachments}
                    onOpenAttachment={openAttachment}
                />
            )}

            {/* Bottom Reply/Forward — only for standalone emails.
                In a thread the root already has actions in its header, and
                each ThreadEmailItem has its own reply/forward controls. */}
            {!isScheduleBox && threadEmails.length === 0 && pendingReplies.length === 0 && (
                <div className="application-btn-multi" id="replyForwardActionButtons">
                    <ul>
                        <li>
                            <a href="" onClick={(e) => { e.preventDefault(); openReplyForward("reply", email, 'replyForwardSection'); }}
                                className="hover-link"
                                data-email-detail-action="reply"
                                data-tooltip-id="my-tooltip"
                                data-tooltip-content="Reply"
                                data-tooltip-place="top"
                            >
                                <InteractiveIcon
                                    defaultIcon={replyIcon}
                                    hoverIcon={replyIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="hover-image me-2 interactive-icon"
                                    renderAs="img"
                                    tooltip=""
                                />
                                Reply
                            </a>
                        </li>
                        <li>
                            <a href="" onClick={(e) => { e.preventDefault(); openReplyForward("replyAll", email, 'replyForwardSection'); }}
                                className="hover-link"
                                data-email-detail-action="replyAll"
                                data-tooltip-id="my-tooltip"
                                data-tooltip-content="Reply all"
                                data-tooltip-place="top"
                            >
                                <InteractiveIcon
                                    defaultIcon={replyAllIcon}
                                    hoverIcon={replyAllIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="hover-image me-2 interactive-icon"
                                    renderAs="img"
                                    tooltip=""
                                />
                                Reply All
                            </a>
                        </li>
                        <li>
                            <a href="" onClick={(e) => { e.preventDefault(); openReplyForward("forward", email, 'replyForwardSection'); }}
                                className="hover-link"
                                data-email-detail-action="forward"
                                data-tooltip-id="my-tooltip"
                                data-tooltip-content="Forward"
                                data-tooltip-place="top"
                            >
                                <InteractiveIcon
                                    defaultIcon={forwardIcon}
                                    hoverIcon={forwardIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="hover-image me-2 interactive-icon"
                                    renderAs="img"
                                    tooltip=""
                                />
                                Forward
                            </a>
                        </li>
                    </ul>
                </div>
            )}

            <div className="reply-section mt-3" id="replyForwardSection">
                {replyForwardState.isOpen && replyForwardState.sourceEmail?.messageId === email.messageId && replyForwardState.sourceEmail && (
                    <Suspense fallback={null}>
                        <ReplyForwardComposer
                            email={replyForwardState.sourceEmail}
                            type={replyForwardState.type!}
                            onClose={closeReplyForward}
                            onEmailSent={handleEmailReplyForward}
                            onPendingReply={handlePendingReply}
                        />
                    </Suspense>
                )}
            </div>

            {/* Thread Emails */}
            {(threadEmails.length > 0 || pendingReplies.length > 0) &&
                <div className="thread-email" id="threadEmailsSection">
                    <Suspense fallback={null}>
                        {shouldCollapseThread && (
                            <ThreadExpandDivider
                                hiddenCount={hiddenThreadCount}
                                onExpand={() => setIsThreadExpanded(true)}
                            />
                        )}
                        {visibleThreadEmails.map((threadEmail, index) => (
                            <ThreadEmailItem
                                key={threadEmail.messageId}
                                email={threadEmail}
                                index={shouldCollapseThread ? (threadEmails.length - visibleThreadEmails.length + index) : index}
                                defaultOpen={threadEmail.messageId === autoOpenMessageId}
                                onEmailSent={handleEmailReplyForward}
                                onPendingReply={handlePendingReply}
                                onThreadEmailRemoved={handleThreadEmailRemoved}
                            />
                        ))}
                        {pendingReplies.map((reply, index) => (
                            <PendingThreadEmailItem
                                key={reply.clientMessageId}
                                reply={reply}
                                index={threadEmails.length + index}
                            />
                        ))}
                    </Suspense>
                </div>
            }
        </div>
    );
};

export default EmailDetail;
