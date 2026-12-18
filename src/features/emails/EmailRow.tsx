import { memo, type MouseEvent, type TouchEvent } from "react";
import attachmentRoundIcon from "@images/attachment-stroke-rounded-icon.svg";
import mailIcon from "@images/mail-icon.svg";
import mailIconHover from "@images/mail-icon-hover.svg";
import envelopOpenIcon from "@images/envelope-open-icon.svg";
import envelopOpenIconHover from "@images/envelope-open-icon-hover.svg";
import trashIcon from "@images/trash-icon.svg";
import trashIconHover from "@images/trash-icon-hover.svg";
import eventIcon from "@images/event-icon.svg";
import starOutlineIcon from "@images/Starred-icon.svg";
import starOutlineIconHover from "@images/Starred-icon-hover.svg";
import starFilledIcon from "@images/star-filled-icon.svg";
import importantIcon from "@images/important-icon.svg";
import importantIconHover from "@images/important-icon-hover.svg";
import importantFilledIcon from "@images/important-filled-icon.svg";
import { isEmailImportant, isEmailStarred } from "@utils/flagUtil";
import AttachmentList from "@components/ui/email/AttachmentList";
import EmailSummaryTooltip from "@components/ui/email/EmailSummaryTooltip";
import InteractiveIcon from "@components/ui/InteractiveIcon";
import { formatDate, TimeFormat } from "@utils/dateUtil";
import { getParticipantsLabel, getSenderLabel, verifyBoxName } from "@utils/emailUtil";
import { useSettings } from "@context/SettingsContext";
import { useMailData, useMailSelection } from "../../context/index";
import type { CalendarInvite } from "@models/Email";

interface EmailRowProps {
    email: EmailDetail;
    isRead: boolean;
    isSelected: boolean;
    isActive: boolean;
    isKeyboardFocus?: boolean;
    isSearch: boolean;
    isScheduled?: boolean;
    boxName: string;
    index: number;
    emails: EmailDetail[];
    onOpenEmail: (uid: number, messageId: string, isSearch: boolean, mongoId?: string) => void;
    onMarkReadUnread: (messageIds: string[], markAsRead: boolean) => void;
    onDelete: (messageIds: string[], isDraftEmail: boolean) => void;
    onToggleSelection: (messageId: string) => void;
    /** Omit to hide the star (Scheduled, local folders). */
    onToggleStar?: (messageId: string, starred: boolean) => void;
    /** Omit to hide the Important toggle (Scheduled, local folders). */
    onToggleImportant?: (messageId: string, important: boolean) => void;
}

/** List payloads may be legacy string[] or `{ email, name }[]`. */
export type ListMailboxParticipant = string | { email?: string; name?: string; address?: string };

export interface EmailDetail {
    _id: string;
    messageId: string;
    uid: number;
    subject: string;
    date: string;
    from: ListMailboxParticipant[];
    to: ListMailboxParticipant[];
    attachments: any;
    threadCount: number;
    threadId: string;
    isDeleted: boolean;
    flags?: string[];
    body?: string;
    bodyText?: string;
    relativeDate?: {
        value: string;
        isOld: boolean;
    };
    calendarInvite?: CalendarInvite | null;
    /** AI-applied label names from the backend labeling pipeline. */
    aiLabels?: Array<string | { name?: string }>;
    isImportant?: boolean;
}

const EmailRow = memo(({
    email,
    isRead,
    isSelected,
    isActive,
    isKeyboardFocus = false,
    isSearch,
    isScheduled = false,
    index,
    emails,
    onOpenEmail,
    onMarkReadUnread,
    onDelete,
    onToggleSelection: _onToggleSelection,
    onToggleStar,
    onToggleImportant,
}: EmailRowProps) => {
    const isStarred = isEmailStarred(email);
    const isImportant = isEmailImportant(email);
    const showFlagButtons = !isScheduled && Boolean(onToggleStar || onToggleImportant);
    const { boxName, userPermissions, activeEmailMessageId } = useMailData();
    const { settings } = useSettings();
    let emailNameOrEmail = getSenderLabel(email.from) || "Unknown";
    if (verifyBoxName(boxName, 'draft') || verifyBoxName(boxName, 'sent')) {
        emailNameOrEmail = getParticipantsLabel(email.to) || 'No Recipients';
    }
    const emailDate = formatDate(email.date, TimeFormat.MONTH_DAY)
    const { toggleEmailSelection, toggleEmailSelectionWithShift, setLastSelectedIndex } = useMailSelection();
    isActive = activeEmailMessageId === (isScheduled ? email._id : email.messageId);
    const safeAttachments = email.attachments
        ? Array.isArray(email.attachments)
            ? email.attachments
            : email.attachments.attachments || []
        : [];
    const showThreadCount =
        settings.threadView &&
        !verifyBoxName(boxName, 'trash') &&
        email.threadCount > 1;

    const summaryEnabled = Boolean(userPermissions?.aiFeatures && !isScheduled && email.messageId);

    const stopRowEvents = {
        onClick: (e: MouseEvent) => e.stopPropagation(),
        // Never tick the checkbox or open the email from an icon.
        onMouseDown: (e: MouseEvent) => e.stopPropagation(),
        onTouchStart: (e: TouchEvent) => e.stopPropagation(),
        onTouchEnd: (e: TouchEvent) => e.stopPropagation(),
    };

    const handleOpenEmail = () => {
        onOpenEmail(email.uid, email.messageId, isSearch, email._id);
    };

    return (
        <tr
            data-id={email._id}
            data-uid={email.uid}
            data-message-id={isScheduled ? email._id : email.messageId}
            data-thread-id={isScheduled ? email._id : email.threadId}
        >
            <td>
                <div
                    className={`mail-message-list${isRead ? " mail-message-read" : ""}${isSelected ? " mail-message-selected" : ""}${isActive ? " mail-message-active" : ""}${isKeyboardFocus ? " is-keyboard-focus" : ""}`}
                    onClick={handleOpenEmail}
                >
                    {/* Checkbox */}
                    <div className="mail-received-check-btn" onMouseDown={(e) => {
                        e.stopPropagation();
                        // Prevent text selection when shift+clicking
                        if ((e.nativeEvent as any).shiftKey) {
                            e.preventDefault();
                            window.getSelection()?.removeAllRanges();
                        }
                    }} onClick={(e) => {
                        e.stopPropagation();
                        e.nativeEvent.stopImmediatePropagation();
                    }}>
                        <div className="checkbox-custom table-check">
                            <input
                                className="list-child list-child-maillist"
                                type="checkbox"
                                id={`checkBox${email.messageId}`}
                                value={isScheduled ? email._id : email.messageId}
                                name="checkbox"
                                checked={isSelected}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(event) => {
                                    // Only toggle selection here; propagation is already stopped on click
                                    if ((event.nativeEvent as any).shiftKey) {
                                        // Prevent text selection when shift-clicking
                                        event.preventDefault();
                                        window.getSelection()?.removeAllRanges();
                                        toggleEmailSelectionWithShift(email.messageId, emails as any);
                                    } else {
                                        toggleEmailSelection(email.messageId);
                                        setLastSelectedIndex(index);
                                    }
                                }}
                            />
                            <label
                                onClick={(e) => e.stopPropagation()}
                                htmlFor={`checkBox${email.messageId}`}
                                className="label-text"
                            />
                        </div>
                    </div>

                    {/* Main content */}
                    <div className="mail-received-info-details-box">
                        {/* Sender + time (time swaps to actions on hover) */}
                        <div className="mail-row-top">
                            <div className="mail-row-sender">
                                <div className="mail-received-name">{emailNameOrEmail}</div>
                                {showThreadCount && (
                                    <span className="badge thread-badge">{email.threadCount}</span>
                                )}
                            </div>

                            <div className="mail-row-meta">
                                {email.calendarInvite && (
                                    <img className="mail-row-event-icon" src={eventIcon} alt="Calendar invite" />
                                )}
                                <div className="mail-received-date">{emailDate}</div>
                            </div>

                            <div className="mail-row-actions" {...stopRowEvents}>
                                {/* Mark Read/Unread - single element to prevent tooltip traveling */}
                                <a
                                    className="hover-link mail-row-icon-btn"
                                    role="button"
                                    aria-label={isRead ? "Mark as unread" : "Mark as read"}
                                    onClick={() => onMarkReadUnread([email.messageId], !isRead)}
                                >
                                    <InteractiveIcon
                                        defaultIcon={isRead ? mailIcon : envelopOpenIcon}
                                        hoverIcon={isRead ? mailIconHover : envelopOpenIconHover}
                                        activeIcon={isRead ? mailIcon : envelopOpenIcon}
                                        isActive={false}
                                        alt=""
                                        className="interactive-icon hover-image"
                                        renderAs="img"
                                        tooltip={isRead ? "Mark as unread" : "Mark as read"}
                                    />
                                </a>

                                <a
                                    className="hover-link mail-row-icon-btn"
                                    role="button"
                                    aria-label="Delete"
                                    onClick={() => onDelete([email.messageId], verifyBoxName(boxName, 'draft'))}
                                >
                                    <InteractiveIcon
                                        defaultIcon={trashIcon}
                                        hoverIcon={trashIconHover}
                                        activeIcon={trashIcon}
                                        isActive={false}
                                        alt=""
                                        className="interactive-icon hover-image"
                                        renderAs="img"
                                        tooltip="Delete"
                                    />
                                </a>
                            </div>
                        </div>

                        {/* Subject + attachment marker */}
                        <div className="mail-row-subject">
                            <div className="mail-received-subject">{email.subject || ""}</div>
                            {safeAttachments.length > 0 && (
                                <img className="mail-row-attach-icon" src={attachmentRoundIcon} alt="" />
                            )}
                        </div>

                        {safeAttachments.length > 0 && (
                            <div className="mail-received-attachment-box d-flex align-items-center">
                                <AttachmentList attachments={safeAttachments} bodyHtml={email.body} maxVisible={2} />
                            </div>
                        )}

                        {/* Important + star on the left, AI summary on the right */}
                        {(showFlagButtons || summaryEnabled) && (
                            <div className="mail-row-bottom">
                                <div className="mail-row-flags" {...stopRowEvents}>
                                    {onToggleImportant && !isScheduled && (
                                        <a
                                            className="hover-link mail-row-icon-btn"
                                            role="button"
                                            aria-label={isImportant ? "Mark as not important" : "Mark as important"}
                                            aria-pressed={isImportant}
                                            onClick={() => onToggleImportant(email.messageId, !isImportant)}
                                        >
                                            <InteractiveIcon
                                                key={isImportant ? "important" : "not-important"}
                                                defaultIcon={isImportant ? importantFilledIcon : importantIcon}
                                                hoverIcon={isImportant ? importantFilledIcon : importantIconHover}
                                                activeIcon={isImportant ? importantFilledIcon : importantIcon}
                                                isActive={false}
                                                alt=""
                                                className="interactive-icon hover-image"
                                                renderAs="img"
                                                tooltip={isImportant ? "Mark as not important" : "Mark as important"}
                                            />
                                        </a>
                                    )}

                                    {onToggleStar && !isScheduled && (
                                        <a
                                            className="hover-link mail-row-icon-btn"
                                            role="button"
                                            aria-label={isStarred ? "Unstar" : "Star"}
                                            aria-pressed={isStarred}
                                            onClick={() => onToggleStar(email.messageId, !isStarred)}
                                        >
                                            <InteractiveIcon
                                                key={isStarred ? "starred" : "not-starred"}
                                                defaultIcon={isStarred ? starFilledIcon : starOutlineIcon}
                                                hoverIcon={isStarred ? starFilledIcon : starOutlineIconHover}
                                                activeIcon={isStarred ? starFilledIcon : starOutlineIcon}
                                                isActive={false}
                                                alt=""
                                                className="interactive-icon hover-image"
                                                renderAs="img"
                                                tooltip={isStarred ? "Unstar" : "Star"}
                                            />
                                        </a>
                                    )}
                                </div>

                                {summaryEnabled && (
                                    <div className="mail-row-summary" {...stopRowEvents}>
                                        <EmailSummaryTooltip messageId={email.messageId} boxName={boxName} />
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </td>
        </tr>
    );
});

export default memo(EmailRow);
