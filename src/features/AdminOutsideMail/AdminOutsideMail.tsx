// import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
// import InteractiveIcon from '@components/ui/InteractiveIcon';
// import CopyEmail from '@components/ui/email/CopyEmail';
// import EmailBody from '@components/ui/email/EmailBody';
// import { useFlatpickrMonthDropdown } from '@components/ui/useFlatpickrMonthDropdown';
// import chevronDownIcon from '@images/chevron-down-icon.svg';
// import chevronLeftIconBig from '@images/chevron-left-icon-big.svg';
// import chevronLeftIconBigHover from '@images/chevron-left-icon-big-hover.svg';
// import chevronRightIconBig from '@images/chevron-right-icon-big.svg';
// import chevronRightIconBigHover from '@images/chevron-right-icon-big-hover.svg';
// import chevronUpIcon from '@images/chevron-up-icon.svg';
// import dateIcon from '@images/date-icon-16.svg';
// import downloadIcon from '@images/arrow-down-tray-icon.svg';
// import downloadIconHover from '@images/arrow-down-tray-icon-hover.svg';
// import functionIcon from '@images/function-icon.svg';
// import functionIconHover from '@images/function-icon-hover.svg';
// import pdfIcon from '@images/pdf-image.png';
// import docIcon from '@images/doc-image.png';
// import xlsIcon from '@images/xls-image.png';
// import zipIcon from '@images/zip-image.png';
// import defaultIcon from '@images/no-image.png';
// import searchIcon from '@images/search-icon.svg';
// import {
//     adminGetOutOfHoursMail,
//     adminGetOutOfHoursMailEmail,
//     adminGetOutsideMail,
//     adminGetOutsideMailAttachment,
//     adminGetOutsideMailEmail,
//     type OutsideMailType,
// } from '@services/adminService/adminService';
// import { downloadBlobFile } from '@services/contact/contactService';
// import { formatDate, TimeFormat } from '@utils/dateUtil';
// import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
// import { createPortal } from 'react-dom';
// import {
//     formatBytes,
//     formatMailDate,
//     mergeOutsideMailDetail,
//     normalizeOutsideMail,
//     prettyDomain,
//     type OutsideMailAttachment,
//     type OutsideMailParty,
//     type OutsideMailPreview,
// } from './OutsideMailDialog';

// const Flatpickr = lazy(() => import('react-flatpickr'));

// const MAIL_PAGE_SIZE_OPTIONS: SingleOption[] = [
//     { label: '10', value: '10' },
//     { label: '25', value: '25' },
//     { label: '50', value: '50' },
//     { label: '100', value: '100' },
// ];

// const SEARCH_DELAY_MS = 400;

// type MailVariant = 'outside' | 'outOfHours';

// const VARIANTS = {
//     outside: {
//         label: 'External emails',
//         emptyMessage: 'No external emails found.',
//         loadError: 'External emails could not be loaded.',
//         showActivity: false,
//         fetchList: adminGetOutsideMail,
//         fetchDetail: adminGetOutsideMailEmail,
//     },
//     outOfHours: {
//         label: 'Out-of-hours emails',
//         emptyMessage: 'No out-of-hours emails found.',
//         loadError: 'Out-of-hours emails could not be loaded.',
//         showActivity: true,
//         fetchList: adminGetOutOfHoursMail,
//         fetchDetail: adminGetOutOfHoursMailEmail,
//     },
// } as const;

// const activityLabel = (reason: string): string => {
//     const normalized = reason.trim().toLowerCase();
//     if (normalized === 'outside_window') return 'Out-of-Hours';
//     if (normalized === 'non_working_day') return 'Non-working day';
//     if (!normalized) return '—';
//     const text = normalized.replace(/_/g, ' ');
//     return text.charAt(0).toUpperCase() + text.slice(1);
// };

// const apiErrorMessage = (response: any, fallback: string): string =>
//     response?.data?.error
//     || response?.data?.message
//     || response?.message
//     || response?.error
//     || fallback;

// const toApiDate = (date: Date): string => formatDate(date, TimeFormat.YYYYMMDD) as string;

// const parseApiDate = (value: string): Date | null => {
//     if (!value) return null;
//     const date = new Date(`${value}T00:00:00`);
//     return Number.isNaN(date.getTime()) ? null : date;
// };

// const datesFromApiBounds = (start: string, end: string): Date[] => {
//     const startDate = parseApiDate(start);
//     const endDate = parseApiDate(end);
//     if (startDate && endDate) return [startDate, endDate];
//     if (startDate) return [startDate];
//     if (endDate) return [endDate];
//     return [];
// };

// const splitValues = (value: string): string[] =>
//     value
//         .split(/[\s,;]+/)
//         .map((item) => item.trim())
//         .filter(Boolean);

// const uniqueValues = (values: string[]): string[] => {
//     const seen = new Set<string>();
//     const next: string[] = [];
//     for (const value of values) {
//         const key = value.toLowerCase();
//         if (seen.has(key)) continue;
//         seen.add(key);
//         next.push(value);
//     }
//     return next;
// };

// const displayDate = (value: string | null): string => {
//     if (!value) return '—';
//     const date = new Date(value);
//     if (Number.isNaN(date.getTime())) return '—';
//     return new Intl.DateTimeFormat(undefined, {
//         month: 'short',
//         day: 'numeric',
//         year: 'numeric',
//         hour: 'numeric',
//         minute: '2-digit',
//     }).format(date);
// };

// const rangeLabel = (page: number, limit: number, total: number): string => {
//     const start = total === 0 ? 0 : (page - 1) * limit + 1;
//     const end = Math.min(page * limit, total);
//     return `${start}–${end} of ${total}`;
// };

// const getVisiblePages = (current: number, totalPages: number): Array<number | 'ellipsis'> => {
//     if (totalPages <= 7) {
//         return Array.from({ length: totalPages }, (_, index) => index + 1);
//     }
//     if (current <= 4) {
//         return [1, 2, 3, 4, 'ellipsis', totalPages];
//     }
//     if (current >= totalPages - 3) {
//         return [1, 'ellipsis', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
//     }
//     return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', totalPages];
// };

// const partyDisplayName = (party: OutsideMailParty | undefined, fallback = ''): string => {
//     if (!party) return fallback || '—';
//     return party.name || party.email.split('@')[0] || party.email || fallback || '—';
// };

// const firstParty = (list: OutsideMailParty[], fallbackText: string): OutsideMailParty => {
//     if (list[0]) return list[0];
//     const emailMatch = fallbackText.match(/<([^>]+)>/);
//     const email = (emailMatch?.[1] || fallbackText).trim();
//     const nameMatch = fallbackText.match(/^(.*?)\s*</);
//     const name = nameMatch?.[1]?.trim() || '';
//     return { name, email };
// };

// const attachmentIcon = (filename: string): string => {
//     const extension = filename.split('.').pop()?.toLowerCase() || '';
//     if (extension === 'pdf') return pdfIcon;
//     if (['doc', 'docx', 'rtf', 'txt'].includes(extension)) return docIcon;
//     if (['xls', 'xlsx', 'csv'].includes(extension)) return xlsIcon;
//     if (['zip', 'rar', '7z'].includes(extension)) return zipIcon;
//     return defaultIcon;
// };

// const looksLikeHtml = (value: string): boolean => /<\/?[a-z][\s\S]*>/i.test(value);

// type FilterChip = {
//     key: string;
//     label: string;
//     onRemove: () => void;
// };

// type FilterChipGroup = {
//     key: string;
//     label: string;
//     chips: FilterChip[];
// };

// const TOOLTIP_GAP = 10;
// const TOOLTIP_VIEWPORT_MARGIN = 8;

// /**
//  * "+N" chip; on hover lists the other recipients in a dark tooltip.
//  * Rendered in a portal with fixed positioning because the table cells and the
//  * scroller clip overflow.
//  */
// const ExtraRecipients = ({ recipients }: { recipients: OutsideMailParty[] }) => {
//     const triggerRef = useRef<HTMLSpanElement | null>(null);
//     const tooltipRef = useRef<HTMLDivElement | null>(null);
//     const [open, setOpen] = useState(false);
//     const [pos, setPos] = useState<{ top: number; left: number; caretLeft: number; placement: 'top' | 'bottom' } | null>(null);

//     useLayoutEffect(() => {
//         if (!open) {
//             setPos(null);
//             return;
//         }
//         const trigger = triggerRef.current;
//         const tooltip = tooltipRef.current;
//         if (!trigger || !tooltip) return;
//         const t = trigger.getBoundingClientRect();
//         const w = tooltip.offsetWidth;
//         const h = tooltip.offsetHeight;
//         const centerX = t.left + t.width / 2;
//         const left = Math.min(
//             Math.max(TOOLTIP_VIEWPORT_MARGIN, centerX - w / 2),
//             window.innerWidth - w - TOOLTIP_VIEWPORT_MARGIN,
//         );
//         const fitsBelow = t.bottom + TOOLTIP_GAP + h <= window.innerHeight - TOOLTIP_VIEWPORT_MARGIN;
//         const placement = fitsBelow || t.top - TOOLTIP_GAP - h < TOOLTIP_VIEWPORT_MARGIN ? 'bottom' : 'top';
//         const top = placement === 'bottom' ? t.bottom + TOOLTIP_GAP : t.top - TOOLTIP_GAP - h;
//         setPos({ top, left, caretLeft: Math.min(Math.max(14, centerX - left), w - 14), placement });
//     }, [open, recipients]);

//     // A fixed tooltip would drift away from its row while scrolling; close it instead.
//     useEffect(() => {
//         if (!open) return;
//         const close = () => setOpen(false);
//         window.addEventListener('scroll', close, true);
//         window.addEventListener('resize', close);
//         return () => {
//             window.removeEventListener('scroll', close, true);
//             window.removeEventListener('resize', close);
//         };
//     }, [open]);

//     if (recipients.length === 0) return null;

//     return (
//         <>
//             <span
//                 ref={triggerRef}
//                 className="admin-outside-party__extra"
//                 tabIndex={0}
//                 aria-label={`${recipients.length} more recipient${recipients.length === 1 ? '' : 's'}`}
//                 onMouseEnter={() => setOpen(true)}
//                 onMouseLeave={() => setOpen(false)}
//                 onFocus={() => setOpen(true)}
//                 onBlur={() => setOpen(false)}
//                 onClick={(e) => e.stopPropagation()}
//             >
//                 +{recipients.length}
//             </span>
//             {open && createPortal(
//                 <div
//                     ref={tooltipRef}
//                     role="tooltip"
//                     className={`admin-outside-recipients-tip admin-outside-recipients-tip--${pos?.placement || 'bottom'}`}
//                     style={{
//                         top: pos?.top ?? 0,
//                         left: pos?.left ?? 0,
//                         visibility: pos ? 'visible' : 'hidden',
//                         ['--caret-left' as string]: `${pos?.caretLeft ?? 0}px`,
//                     }}
//                 >
//                     <span className="admin-outside-recipients-tip__label">
//                         Other recipients ({recipients.length})
//                     </span>
//                     <ul className="admin-outside-recipients-tip__list">
//                         {recipients.map((recipient, index) => {
//                             const recipientName = recipient.name && recipient.name !== recipient.email ? recipient.name : '';
//                             return (
//                                 <li key={`${recipient.email}-${index}`} className="admin-outside-recipients-tip__item">
//                                     {recipientName && (
//                                         <span className="admin-outside-recipients-tip__name">{recipientName}</span>
//                                     )}
//                                     <span className="admin-outside-recipients-tip__email">
//                                         {recipient.email || recipient.name}
//                                     </span>
//                                 </li>
//                             );
//                         })}
//                     </ul>
//                 </div>,
//                 document.body,
//             )}
//         </>
//     );
// };

// const PartyCell = ({
//     party,
//     badge,
//     extraRecipients = [],
// }: {
//     party: OutsideMailParty;
//     badge?: 'sent' | 'received' | '';
//     extraRecipients?: OutsideMailParty[];
// }) => {
//     const name = partyDisplayName(party);
//     const initial = (name || party.email || '?').charAt(0).toUpperCase();
//     return (
//         <div className="admin-outside-party">
//             <span className="mail-profile-label admin-outside-party__avatar">{initial}</span>
//             <span className="admin-outside-party__text">
//                 <span className="admin-outside-party__name-row">
//                     <span className="admin-outside-party__name" title={name}>{name}</span>
//                     {badge === 'sent' && <span className="admin-outside-badge admin-outside-badge--sent">Sent</span>}
//                     {badge === 'received' && (
//                         <span className="admin-outside-badge admin-outside-badge--received">Received</span>
//                     )}
//                 </span>
//                 <span className="admin-outside-party__email-row">
//                     <span className="admin-outside-party__email" title={party.email}>{party.email || '—'}</span>
//                     <ExtraRecipients recipients={extraRecipients} />
//                 </span>
//             </span>
//         </div>
//     );
// };

// const toRecipientItems = (parties: OutsideMailParty[]) =>
//     parties
//         .filter((party) => party.email || party.name)
//         .map((party) => ({
//             name: partyDisplayName(party),
//             email: party.email || party.name || '',
//         }));

// const PREVIEW_VISIBLE_RECIPIENTS = 2;

// const RecipientChip = ({
//     name,
//     email,
// }: {
//     name: string;
//     email: string;
// }) => {
//     const initial = (name || email || '?').charAt(0).toUpperCase();
//     return (
//         <div className="from-cc-details position-relative">
//             <span className="email-address">{email || name}</span>
//             <CopyEmail name={name || email} email={email} initial={initial} />
//         </div>
//     );
// };

// const ExpandedPanel = ({
//     email,
//     loading,
//     error,
//     onDownload,
// }: {
//     email: OutsideMailPreview;
//     loading: boolean;
//     error: string;
//     onDownload: (attachment: OutsideMailAttachment) => void;
// }) => {
//     const [recipientsExpanded, setRecipientsExpanded] = useState(false);
//     const from = firstParty(email.fromList, email.from);
//     const fromName = partyDisplayName(from);
//     const fromEmail = from.email || '';
//     const fromInitial = (fromName || fromEmail || '?').charAt(0).toUpperCase();
//     const toRecipients = toRecipientItems(
//         email.toList.length
//             ? email.toList
//             : (email.to ? [firstParty([], email.to)] : []),
//     );
//     const ccRecipients = toRecipientItems(email.ccList);
//     const bccRecipients = toRecipientItems(email.bccList);
//     const hasCc = ccRecipients.length > 0;
//     const hasBcc = bccRecipients.length > 0;
//     const hasMoreRecipients = toRecipients.length > PREVIEW_VISIBLE_RECIPIENTS || hasCc || hasBcc;
//     const visibleToRecipients = recipientsExpanded
//         ? toRecipients
//         : toRecipients.slice(0, PREVIEW_VISIBLE_RECIPIENTS);
//     const htmlBody = email.body && looksLikeHtml(email.body) ? email.body : '';
//     const plainBody = email.bodyText || (!htmlBody ? email.body : '');
//     const totalAttachmentBytes = email.attachments.reduce((sum, item) => sum + (item.size || 0), 0);

//     const toggleRecipients = (event: MouseEvent) => {
//         event.preventDefault();
//         event.stopPropagation();
//         setRecipientsExpanded((open) => !open);
//     };

//     const DropToggleButton = ({
//         expanded,
//         labelExpand,
//         labelCollapse,
//     }: {
//         expanded: boolean;
//         labelExpand: string;
//         labelCollapse: string;
//     }) => (
//         <button
//             type="button"
//             className={`admin-outside-expand__drop-btn${expanded ? ' is-expanded' : ''}`}
//             onClick={toggleRecipients}
//             aria-label={expanded ? labelCollapse : labelExpand}
//             aria-expanded={expanded}
//         >
//             <img src={expanded ? chevronUpIcon : chevronDownIcon} alt="" />
//         </button>
//     );

//     const renderRecipientRow = (
//         label: string,
//         recipients: Array<{ name: string; email: string }>,
//         showToggle: boolean,
//     ) => (
//         <div className="mail-details-information-details-box d-flex align-items-start m-0">
//             <span className="label-sm flex-shrink-0">{label}</span>
//             <div className="d-flex align-items-center flex-wrap flex-grow-1 tomail-list" style={{ minWidth: 0 }}>
//                 {recipients.length === 0 ? (
//                     <span className="admin-outside-expand__empty">—</span>
//                 ) : (
//                     recipients.map((recipient, index) => (
//                         <RecipientChip
//                             key={`${label}-${recipient.email}-${index}`}
//                             name={recipient.name}
//                             email={recipient.email}
//                         />
//                     ))
//                 )}
//                 {showToggle && (
//                     <DropToggleButton
//                         expanded={recipientsExpanded}
//                         labelExpand="Show more recipients"
//                         labelCollapse="Hide extra recipients"
//                     />
//                 )}
//             </div>
//         </div>
//     );

//     return (
//         <div className="admin-outside-expand">
//             <h4 className="admin-outside-expand__subject">{email.subject || '(No subject)'}</h4>

//             <div className="mail-message-send--information-details-box admin-outside-expand__meta">
//                 <div className="d-block">
//                     <div className="mail-details-information-details-box d-flex align-items-start justify-content-between">
//                         <div className="d-flex align-items-center justify-content-between position-relative profile-main-box">
//                             <span className="label-sm">From</span>
//                             <div className="d-flex align-items-center profile-section">
//                                 <span className="mail-profile-label ms-0">{fromInitial}</span>
//                                 <div className="d-block">
//                                     <span className="mail-profile-name d-block">{fromName}</span>
//                                     <span className="mail-profile-id d-block">{fromEmail || '—'}</span>
//                                 </div>
//                             </div>
//                             <CopyEmail name={fromName} email={fromEmail} initial={fromInitial} />
//                         </div>

//                         <span className="info-received-details d-block">
//                             {formatMailDate(email.date, 'full')}
//                         </span>
//                     </div>

//                     <div className="d-flex align-items-end justify-content-between cc-bcc-to-info">
//                         <div className="d-block" style={{ minWidth: 0, flex: 1 }}>
//                             {renderRecipientRow(
//                                 'To',
//                                 visibleToRecipients,
//                                 hasMoreRecipients && (!recipientsExpanded || (!hasCc && !hasBcc)),
//                             )}

//                             {recipientsExpanded && hasCc && renderRecipientRow(
//                                 'CC',
//                                 ccRecipients,
//                                 !hasBcc,
//                             )}

//                             {recipientsExpanded && hasBcc && renderRecipientRow(
//                                 'BCC',
//                                 bccRecipients,
//                                 true,
//                             )}
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             <div className="admin-outside-expand__body">
//                 {loading ? (
//                     <div className="admin-outside-expand__status d-flex justify-content-center align-items-center py-3">
//                         <div style={{ width: 28, height: 28, border: '3px solid #e0e0e0', borderTop: '3px solid #0097ef', borderRadius: '50%', animation: 'spin 0.75s linear infinite' }} />
//                     </div>
//                 ) : htmlBody ? (
//                     <EmailBody html={htmlBody} />
//                 ) : plainBody ? (
//                     <p className="admin-outside-expand__plain">{plainBody}</p>
//                 ) : (
//                     <p className="admin-outside-expand__status">
//                         {error || 'This email has no message body.'}
//                     </p>
//                 )}
//             </div>

//             {email.attachments.length > 0 && (
//                 <div className="admin-outside-expand__attachments application-attachments-box no-border">
//                     <div className="admin-outside-expand__attachments-head application-attachments-header">
//                         <div className="sm-name">
//                             {email.attachments.length} Attachment{email.attachments.length === 1 ? '' : 's'}
//                             <span className="space-size ms-2">{formatBytes(totalAttachmentBytes)}</span>
//                         </div>
//                     </div>
//                     <div className="attachments-pdf-box-main d-flex align-items-start flex-wrap">
//                         {email.attachments.map((attachment) => {
//                             const extension = (attachment.filename.split('.').pop() || 'file').toUpperCase();
//                             return (
//                                 <div
//                                     key={attachment.id}
//                                     className="attachments-pdf-box admin-outside-attachment-card"
//                                     title={attachment.filename}
//                                 >
//                                     <div className="attachments-img-box">
//                                         <img
//                                             className="attachments-img-box-img"
//                                             src={attachmentIcon(attachment.filename)}
//                                             alt=""
//                                         />
//                                         <div className="attachments-pdf-download">
//                                             <button
//                                                 type="button"
//                                                 className="hover-link single-icon"
//                                                 onClick={() => onDownload(attachment)}
//                                                 aria-label={`Download ${attachment.filename}`}
//                                             >
//                                                 <InteractiveIcon
//                                                     defaultIcon={downloadIcon}
//                                                     hoverIcon={downloadIconHover}
//                                                     activeIcon=""
//                                                     isActive={false}
//                                                     alt=""
//                                                     className="interactive-icon hover-image"
//                                                     renderAs="img"
//                                                     tooltip="Download"
//                                                 />
//                                             </button>
//                                         </div>
//                                     </div>
//                                     <div className="admin-outside-attachment-card__caption">
//                                         <div className="admin-outside-attachment-card__name" title={attachment.filename}>
//                                             {attachment.filename}
//                                         </div>
//                                         <div className="space-size">
//                                             {extension}
//                                             {' · '}
//                                             {formatBytes(attachment.size)}
//                                         </div>
//                                     </div>
//                                 </div>
//                             );
//                         })}
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };

// const AdminOutsideMail = ({ variant = 'outside' }: { variant?: MailVariant }) => {
//     const config = VARIANTS[variant];
//     const colSpan = config.showActivity ? 8 : 7;
//     const [direction, setDirection] = useState<OutsideMailType>('all');
//     const [emails, setEmails] = useState<OutsideMailPreview[]>([]);
//     const [emailsLoading, setEmailsLoading] = useState(true);
//     const [emailError, setEmailError] = useState('');
//     const [notConfiguredMessage, setNotConfiguredMessage] = useState('');
//     const [mailSearch, setMailSearch] = useState('');
//     const [mailQuery, setMailQuery] = useState('');
//     const [mailDomainDraft, setMailDomainDraft] = useState('');
//     const [mailFromDraft, setMailFromDraft] = useState('');
//     const [mailToDraft, setMailToDraft] = useState('');
//     const [mailDateRangeDraft, setMailDateRangeDraft] = useState<Date[]>([]);
//     const [mailDomains, setMailDomains] = useState<string[]>([]);
//     const [mailFromAddresses, setMailFromAddresses] = useState<string[]>([]);
//     const [mailToAddresses, setMailToAddresses] = useState<string[]>([]);
//     const [mailStartDate, setMailStartDate] = useState('');
//     const [mailEndDate, setMailEndDate] = useState('');
//     const [mailFilterError, setMailFilterError] = useState('');
//     const [isMailFilterOpen, setIsMailFilterOpen] = useState(false);
//     const [pageSize, setPageSize] = useState(MAIL_PAGE_SIZE_OPTIONS[0].value);
//     const [mailPage, setMailPage] = useState(1);
//     const [mailTotal, setMailTotal] = useState(0);
//     const [goToPage, setGoToPage] = useState('');
//     const [expandedId, setExpandedId] = useState<string | null>(null);
//     const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
//     const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
//     const mailQueryRef = useRef(mailQuery);
//     const mailFilterRef = useRef<HTMLDivElement | null>(null);
//     const tableScrollRef = useRef<HTMLDivElement | null>(null);
//     const mountMailFilterMonthDropdown = useFlatpickrMonthDropdown(0);
//     const mountMailFilterMonthDropdownRef = useRef(mountMailFilterMonthDropdown);
//     mountMailFilterMonthDropdownRef.current = mountMailFilterMonthDropdown;

//     const scrollExpandedIntoView = (emailId: string) => {
//         const container = tableScrollRef.current;
//         if (!container) return;
//         const summaryRow = container.querySelector(
//             `tr[data-outside-open-id="${CSS.escape(emailId)}"]`,
//         ) as HTMLElement | null;
//         if (!summaryRow) return;
//         const detailRow = summaryRow.nextElementSibling as HTMLElement | null;
//         const topEl = summaryRow;
//         const bottomEl = detailRow?.classList.contains('admin-outside-table__open-detail')
//             ? detailRow
//             : summaryRow;

//         const containerRect = container.getBoundingClientRect();
//         const topRect = topEl.getBoundingClientRect();
//         const bottomRect = bottomEl.getBoundingClientRect();
//         const bottomGap = 8;
//         const overflowBottom = bottomRect.bottom - (containerRect.bottom - bottomGap);

//         // Enough space below the row — keep position and open preview downward.
//         if (overflowBottom <= 2) return;

//         // Only for bottom rows: scroll up just enough to fit the preview.
//         const maxUp = Math.max(0, topRect.top - containerRect.top - 8);
//         const delta = Math.min(overflowBottom, maxUp);
//         if (delta < 2) return;
//         container.scrollBy({ top: delta, behavior: 'smooth' });
//     };

//     const mailFilterDateOptions = useMemo(() => ({
//         mode: 'range' as const,
//         dateFormat: 'd-m-Y',
//         allowInput: true,
//         closeOnSelect: false,
//         onReady: (_dates: Date[], _str: string, instance: any) => {
//             mountMailFilterMonthDropdownRef.current(instance);
//         },
//     }), []);

//     mailQueryRef.current = mailQuery;

//     const hasMailFilters = mailDomains.length > 0
//         || mailFromAddresses.length > 0
//         || mailToAddresses.length > 0
//         || !!mailStartDate
//         || !!mailEndDate;
//     const pageSizeNum = Number(pageSize) || 10;
//     const mailTotalPages = Math.max(1, Math.ceil(mailTotal / pageSizeNum) || 1);
//     const visibleMailPages = useMemo(
//         () => getVisiblePages(mailPage, mailTotalPages),
//         [mailPage, mailTotalPages],
//     );
//     const goToPageNum = parseInt(goToPage, 10);
//     const canGoToPage = Number.isInteger(goToPageNum)
//         && goToPageNum >= 1
//         && goToPageNum <= mailTotalPages
//         && mailTotal > 0
//         && !emailsLoading;

//     const handleGoToPage = () => {
//         if (!canGoToPage) return;
//         setMailPage(goToPageNum);
//         setGoToPage('');
//     };

//     useEffect(() => {
//         const handle = setTimeout(() => {
//             const next = mailSearch.trim();
//             if (mailQueryRef.current === next) return;
//             setMailPage(1);
//             setMailQuery(next);
//         }, SEARCH_DELAY_MS);
//         return () => clearTimeout(handle);
//     }, [mailSearch]);

//     useEffect(() => {
//         if (!isMailFilterOpen) return;
//         const onPointerDown = (event: globalThis.MouseEvent) => {
//             const target = event.target as Element | null;
//             if (!target) return;
//             if (target.closest('.flatpickr-calendar')) return;
//             if (!mailFilterRef.current?.contains(target)) {
//                 setIsMailFilterOpen(false);
//             }
//         };
//         document.addEventListener('mousedown', onPointerDown);
//         return () => document.removeEventListener('mousedown', onPointerDown);
//     }, [isMailFilterOpen]);

//     useEffect(() => {
//         let cancelled = false;

//         const loadEmails = async () => {
//             setEmailsLoading(true);
//             setEmailError('');
//             setNotConfiguredMessage('');
//             try {
//                 const response = await config.fetchList({
//                     type: direction,
//                     search: mailQuery,
//                     domains: mailDomains,
//                     fromAddresses: mailFromAddresses,
//                     toAddresses: mailToAddresses,
//                     startDate: mailStartDate || undefined,
//                     endDate: mailEndDate || undefined,
//                     page: mailPage,
//                     limit: pageSizeNum,
//                 });

//                 if (cancelled) return;

//                 if (response?.statusCode && response.statusCode !== 200) {
//                     setEmails([]);
//                     setMailTotal(0);
//                     setEmailError(apiErrorMessage(response, config.loadError));
//                     return;
//                 }

//                 const payload = response?.data ?? {};
//                 if (payload.configured === false) {
//                     setNotConfiguredMessage(payload.message || 'Standard hours are not configured.');
//                 }
//                 const nextEmails = (Array.isArray(payload.emails) ? payload.emails : [])
//                     .map((item: any, index: number) => normalizeOutsideMail(item, index));
//                 const total = Number(payload.total ?? nextEmails.length) || 0;
//                 setEmails(nextEmails);
//                 setMailTotal(total);
//                 setExpandedId(null);

//                 const maxPage = Math.max(1, Math.ceil(total / pageSizeNum) || 1);
//                 if (mailPage > maxPage) setMailPage(maxPage);
//             } catch (error) {
//                 console.error('Failed to load mail list', error);
//                 if (!cancelled) {
//                     setEmails([]);
//                     setMailTotal(0);
//                     setEmailError(config.loadError);
//                 }
//             } finally {
//                 if (!cancelled) setEmailsLoading(false);
//             }
//         };

//         loadEmails();
//         return () => {
//             cancelled = true;
//         };
//     }, [
//         config,
//         direction,
//         mailQuery,
//         mailDomains,
//         mailFromAddresses,
//         mailToAddresses,
//         mailStartDate,
//         mailEndDate,
//         mailPage,
//         pageSizeNum,
//     ]);

//     const clearMailFiltersState = () => {
//         setMailDomainDraft('');
//         setMailFromDraft('');
//         setMailToDraft('');
//         setMailDateRangeDraft([]);
//         setMailDomains([]);
//         setMailFromAddresses([]);
//         setMailToAddresses([]);
//         setMailStartDate('');
//         setMailEndDate('');
//         setMailFilterError('');
//         setIsMailFilterOpen(false);
//     };

//     const changeDirection = (next: OutsideMailType) => {
//         if (next === direction) return;
//         setDirection(next);
//         setMailPage(1);
//     };

//     const handlePageSizeChange = (value: string | null) => {
//         if (!value || value === pageSize) return;
//         setPageSize(value);
//         setMailPage(1);
//     };

//     const syncMailFilterDraft = () => {
//         setMailDomainDraft(mailDomains.join(', '));
//         setMailFromDraft(mailFromAddresses.join(', '));
//         setMailToDraft(mailToAddresses.join(', '));
//         setMailDateRangeDraft(datesFromApiBounds(mailStartDate, mailEndDate));
//         setMailFilterError('');
//     };

//     const toggleMailFilter = () => {
//         if (isMailFilterOpen) {
//             setIsMailFilterOpen(false);
//             return;
//         }
//         syncMailFilterDraft();
//         setIsMailFilterOpen(true);
//     };

//     const resetMailFilters = () => {
//         clearMailFiltersState();
//         setMailPage(1);
//     };

//     const applyMailFilters = () => {
//         const nextDomains = uniqueValues(splitValues(mailDomainDraft));
//         const nextFrom = uniqueValues(splitValues(mailFromDraft));
//         const nextTo = uniqueValues(splitValues(mailToDraft));
//         const dates = mailDateRangeDraft.filter((date) => date instanceof Date && !Number.isNaN(date.getTime()));

//         let nextStart = '';
//         let nextEnd = '';
//         if (dates.length === 1) {
//             nextStart = toApiDate(dates[0]);
//         } else if (dates.length >= 2) {
//             nextStart = toApiDate(dates[0]);
//             nextEnd = toApiDate(dates[1]);
//         }

//         if (nextStart && nextEnd && nextStart > nextEnd) {
//             setMailFilterError('Start date cannot be after end date.');
//             return;
//         }

//         setMailFilterError('');
//         setMailDomains(nextDomains);
//         setMailFromAddresses(nextFrom);
//         setMailToAddresses(nextTo);
//         setMailStartDate(nextStart);
//         setMailEndDate(nextEnd);
//         setMailPage(1);
//         setIsMailFilterOpen(false);
//     };

//     const filterChipGroups = useMemo<FilterChipGroup[]>(() => {
//         const groups: FilterChipGroup[] = [];
//         const listGroup = (
//             key: string,
//             label: string,
//             values: string[],
//             setValues: (update: (current: string[]) => string[]) => void,
//             display: (value: string) => string = (value) => value,
//         ) => {
//             if (!values.length) return;
//             groups.push({
//                 key,
//                 label,
//                 chips: values.map((value) => ({
//                     key: `${key}:${value.toLowerCase()}`,
//                     label: display(value),
//                     onRemove: () => {
//                         setValues((current) => current.filter((item) => item.toLowerCase() !== value.toLowerCase()));
//                         setMailPage(1);
//                     },
//                 })),
//             });
//         };
//         listGroup('domain', 'Domain', mailDomains, setMailDomains, prettyDomain);
//         listGroup('to', 'To', mailToAddresses, setMailToAddresses);
//         listGroup('from', 'From', mailFromAddresses, setMailFromAddresses);
//         if (mailStartDate || mailEndDate) {
//             const startLabel = mailStartDate
//                 ? formatDate(parseApiDate(mailStartDate) || new Date(mailStartDate), TimeFormat.DD_MM_YYYY)
//                 : '';
//             const endLabel = mailEndDate
//                 ? formatDate(parseApiDate(mailEndDate) || new Date(mailEndDate), TimeFormat.DD_MM_YYYY)
//                 : '';
//             const dateLabel = startLabel && endLabel
//                 ? `${startLabel} to ${endLabel}`
//                 : String(startLabel || endLabel);
//             groups.push({
//                 key: 'date',
//                 label: 'Date',
//                 chips: [{
//                     key: `date:${mailStartDate}:${mailEndDate}`,
//                     label: dateLabel,
//                     onRemove: () => {
//                         setMailStartDate('');
//                         setMailEndDate('');
//                         setMailDateRangeDraft([]);
//                         setMailPage(1);
//                     },
//                 }],
//             });
//         }
//         return groups;
//     }, [mailDomains, mailFromAddresses, mailToAddresses, mailStartDate, mailEndDate]);

//     const loadEmailDetail = async (email: OutsideMailPreview) => {
//         if (email.body || email.bodyText) return;
//         setDetailLoadingId(email.id);
//         setDetailErrors((current) => {
//             const next = { ...current };
//             delete next[email.id];
//             return next;
//         });
//         try {
//             const response = await config.fetchDetail(email.user?.id, email.id);
//             if (response?.statusCode && response.statusCode !== 200) {
//                 setDetailErrors((current) => ({
//                     ...current,
//                     [email.id]: apiErrorMessage(response, 'The message body could not be loaded.'),
//                 }));
//                 return;
//             }
//             const payload = response?.data ?? {};
//             const raw = payload.email ?? payload;
//             if (!raw || typeof raw !== 'object') {
//                 setDetailErrors((current) => ({
//                     ...current,
//                     [email.id]: 'The message body could not be loaded.',
//                 }));
//                 return;
//             }
//             const detail = normalizeOutsideMail(raw);
//             setEmails((current) => current.map((item) => (
//                 item.id === email.id ? mergeOutsideMailDetail(item, detail) : item
//             )));
//         } catch (error) {
//             console.error('Failed to load mail detail', error);
//             setDetailErrors((current) => ({
//                 ...current,
//                 [email.id]: 'The message body could not be loaded.',
//             }));
//         } finally {
//             setDetailLoadingId((current) => (current === email.id ? null : current));
//         }
//     };

//     useEffect(() => {
//         if (!expandedId) return;
//         let cancelled = false;
//         const timers: number[] = [];
//         const run = () => {
//             if (cancelled) return;
//             scrollExpandedIntoView(expandedId);
//         };
//         const frame = window.requestAnimationFrame(() => {
//             run();
//             timers.push(window.setTimeout(run, 80));
//             timers.push(window.setTimeout(run, 240));
//         });
//         return () => {
//             cancelled = true;
//             window.cancelAnimationFrame(frame);
//             timers.forEach((timer) => window.clearTimeout(timer));
//         };
//     }, [expandedId, detailLoadingId, emails]);

//     const toggleExpanded = (email: OutsideMailPreview) => {
//         if (expandedId === email.id) {
//             setExpandedId(null);
//             return;
//         }
//         setExpandedId(email.id);
//         void loadEmailDetail(email);
//     };

//     const handleDownloadAttachment = async (email: OutsideMailPreview, attachment: OutsideMailAttachment) => {
//         const userId = email.user?.id;
//         if (!userId) {
//             setDetailErrors((current) => ({
//                 ...current,
//                 [email.id]: 'Attachment owner is missing for download.',
//             }));
//             return;
//         }
//         const result = await adminGetOutsideMailAttachment({
//             userId,
//             id: email.id,
//             attachmentId: attachment.id,
//         });
//         if (!result.success || !result.blob) {
//             setDetailErrors((current) => ({
//                 ...current,
//                 [email.id]: result.message || 'Attachment download failed.',
//             }));
//             return;
//         }
//         downloadBlobFile(result.blob, attachment.filename || 'attachment');
//     };

//     const emptyCopy = notConfiguredMessage
//         || (mailQuery || hasMailFilters ? 'No emails match this search.' : config.emptyMessage);

//     return (
//         <div className="admin-outside-mail admin-outside-mail--external">
//             <section className="admin-outside-mail__detail admin-outside-mail__detail--full">
//                 <div className="admin-outside-mail__toolbar">
//                     <div className="admin-outside-mail__toolbar-start">
//                         <div className="admin-outside-mail__tabs" role="tablist" aria-label={config.label}>
//                             {([
//                                 ['all', 'All'],
//                                 ['sent', 'Sent'],
//                                 ['received', 'Received'],
//                             ] as const).map(([value, label]) => (
//                                 <button
//                                     key={value}
//                                     type="button"
//                                     role="tab"
//                                     aria-selected={direction === value}
//                                     className={`admin-outside-mail__tab ${direction === value ? 'active' : ''}`}
//                                     onClick={() => changeDirection(value)}
//                                 >
//                                     {label}
//                                 </button>
//                             ))}
//                         </div>
//                         <div className="admin-outside-mail__email-search admin-outside-mail__email-search--filter" ref={mailFilterRef}>
//                             <img src={searchIcon} alt="" />
//                             <input
//                                 type="search"
//                                 className="form-control"
//                                 placeholder="Search"
//                                 value={mailSearch}
//                                 onChange={(event) => setMailSearch(event.target.value)}
//                             />
//                             <button
//                                 type="button"
//                                 className={`btn btnic btn-grey dropdown-toggle t-filter-btn hover-link admin-rule-user-filter-btn${isMailFilterOpen || hasMailFilters ? ' active' : ''}`}
//                                 onClick={toggleMailFilter}
//                                 aria-expanded={isMailFilterOpen}
//                                 aria-label="Show search options"
//                             >
//                                 <InteractiveIcon
//                                     defaultIcon={functionIcon}
//                                     hoverIcon={functionIconHover}
//                                     activeIcon=""
//                                     isActive={false}
//                                     alt=""
//                                     className="interactive-icon hover-image"
//                                     renderAs="img"
//                                     tooltip="Show search options"
//                                 />
//                             </button>
//                             <div className={`dropdown-menu more-list admin-rule-user-filter-menu admin-rule-mail-filter-menu${isMailFilterOpen ? ' show' : ''}`}>
//                                 <form
//                                     onSubmit={(event) => {
//                                         event.preventDefault();
//                                         applyMailFilters();
//                                     }}
//                                 >
//                                     <div className="filter-body">
//                                         <div className="form-group form-row">
//                                             <label className="control-label" htmlFor="outside-mail-domain-filter">Domain</label>
//                                             <div className="input-control">
//                                                 <input
//                                                     id="outside-mail-domain-filter"
//                                                     type="search"
//                                                     className="form-control"
//                                                     placeholder="e.g. gmail.com, yahoo.com"
//                                                     value={mailDomainDraft}
//                                                     onChange={(event) => setMailDomainDraft(event.target.value)}
//                                                 />
//                                             </div>
//                                         </div>
//                                         <div className="form-group form-row">
//                                             <label className="control-label" htmlFor="outside-mail-from-filter">From</label>
//                                             <div className="input-control">
//                                                 <input
//                                                     id="outside-mail-from-filter"
//                                                     type="search"
//                                                     className="form-control"
//                                                     placeholder="Sender email(s)"
//                                                     value={mailFromDraft}
//                                                     onChange={(event) => setMailFromDraft(event.target.value)}
//                                                 />
//                                             </div>
//                                         </div>
//                                         <div className="form-group form-row">
//                                             <label className="control-label" htmlFor="outside-mail-to-filter">To</label>
//                                             <div className="input-control">
//                                                 <input
//                                                     id="outside-mail-to-filter"
//                                                     type="search"
//                                                     className="form-control"
//                                                     placeholder="Recipient email(s)"
//                                                     value={mailToDraft}
//                                                     onChange={(event) => setMailToDraft(event.target.value)}
//                                                 />
//                                             </div>
//                                         </div>
//                                         <div className="form-group form-row">
//                                             <label className="control-label">Date</label>
//                                             <div className="input-icon-add">
//                                                 <img src={dateIcon} alt="" className="input-icon-1" />
//                                                 <Suspense fallback={<input className="form-control" placeholder="Loading date picker..." readOnly />}>
//                                                     <Flatpickr
//                                                         value={mailDateRangeDraft}
//                                                         onChange={(dates, _dateStr, instance) => {
//                                                             setMailDateRangeDraft(dates);
//                                                             if (dates.length === 2) instance.close();
//                                                         }}
//                                                         options={mailFilterDateOptions}
//                                                         className="form-control DateRangePickerStaticTop"
//                                                         placeholder="Select date range"
//                                                     />
//                                                 </Suspense>
//                                             </div>
//                                         </div>
//                                         {mailFilterError && (
//                                             <p className="admin-rule-user-filter-error">{mailFilterError}</p>
//                                         )}
//                                     </div>
//                                     <div className="filter-footer">
//                                         <button type="button" className="btn-new" onClick={resetMailFilters}>Reset</button>
//                                         <button type="submit" className="btn-new btn-new-bg">Search</button>
//                                     </div>
//                                 </form>
//                             </div>
//                         </div>
//                     </div>
//                     <div className="admin-outside-mail__toolbar-end">
//                         <div className="admin-page-size">
//                             <div className="input-control" style={{ width: '68px' }}>
//                                 <Select2Wrapper
//                                     value={pageSize}
//                                     onChange={handlePageSizeChange}
//                                     options={MAIL_PAGE_SIZE_OPTIONS}
//                                     placeholder="10"
//                                     isMulti={false}
//                                 />
//                             </div>
//                         </div>
//                     </div>
//                 </div>

//                 {filterChipGroups.length > 0 && (
//                     <div className="admin-outside-mail__chips">
//                         {filterChipGroups.map((group) => (
//                             <div key={group.key} className="admin-outside-filter-group">
//                                 <span className="admin-outside-filter-group__label">{group.label}:</span>
//                                 {group.chips.map((chip) => (
//                                     <button
//                                         key={chip.key}
//                                         type="button"
//                                         className="admin-outside-filter-chip"
//                                         onClick={chip.onRemove}
//                                         aria-label={`Remove ${group.label} filter ${chip.label}`}
//                                     >
//                                         <span>{chip.label}</span>
//                                         <span className="admin-outside-filter-chip__close" aria-hidden="true">×</span>
//                                     </button>
//                                 ))}
//                             </div>
//                         ))}
//                         <button
//                             type="button"
//                             className="admin-outside-filter-chip admin-outside-filter-chip--clear"
//                             onClick={resetMailFilters}
//                         >
//                             Clear All
//                         </button>
//                     </div>
//                 )}

//                 <div className="admin-outside-mail__table-scroll" ref={tableScrollRef}>
//                     <table className="admin-outside-table admin-outside-table--external">
//                         <colgroup>
//                             <col className="admin-outside-col-no" />
//                             <col className="admin-outside-col-from" />
//                             <col className="admin-outside-col-to" />
//                             <col className="admin-outside-col-subject" />
//                             {config.showActivity && <col className="admin-outside-col-activity" />}
//                             <col className="admin-outside-col-date" />
//                             <col className="admin-outside-col-domain" />
//                             <col className="admin-outside-col-view" />
//                         </colgroup>
//                         <thead>
//                             <tr>
//                                 <th><span className="admin-outside-table__head-label">No.</span></th>
//                                 <th><span className="admin-outside-table__head-label">From <span className="table-th-text-separation-cross">/</span> Sender</span></th>
//                                 <th><span className="admin-outside-table__head-label">To <span className="table-th-text-separation-cross">/</span> Recipient(s)</span></th>
//                                 <th><span className="admin-outside-table__head-label">Subject</span></th>
//                                 {config.showActivity && (
//                                     <th><span className="admin-outside-table__head-label">Activity Type</span></th>
//                                 )}
//                                 <th><span className="admin-outside-table__head-label">Date</span></th>
//                                 <th><span className="admin-outside-table__head-label">Outside domain</span></th>
//                                 <th ><span className="admin-outside-table__head-label"> </span></th>
//                             </tr>
//                         </thead>
//                         <tbody>
//                             {emailsLoading ? (
//                                 <tr>
//                                     <td colSpan={colSpan} className="admin-outside-table__status">
//                                         <div style={{ width: 28, height: 28, border: '3px solid #e0e0e0', borderTop: '3px solid #0097ef', borderRadius: '50%', animation: 'spin 0.75s linear infinite', margin: '0 auto' }} />
//                                     </td>
//                                 </tr>
//                             ) : emailError ? (
//                                 <tr>
//                                     <td colSpan={colSpan} className="admin-outside-table__status">{emailError}</td>
//                                 </tr>
//                             ) : emails.length === 0 ? (
//                                 <tr>
//                                     <td colSpan={colSpan} className="admin-outside-table__status">{emptyCopy}</td>
//                                 </tr>
//                             ) : (
//                                 emails.flatMap((email, index) => {
//                                     const from = firstParty(email.fromList, email.from);
//                                     const to = firstParty(email.toList, email.to);
//                                     const extraRecipients = email.toList.slice(1);
//                                     const domainLabel = prettyDomain(email.outsideDomains[0] || email.outsideDomain.split(',')[0] || '');
//                                     const rowNumber = (mailPage - 1) * pageSizeNum + index + 1;
//                                     const isExpanded = expandedId === email.id;
//                                     const directionBadge = email.direction || email.type;

//                                     const summaryRow = (
//                                         <tr
//                                             key={email.id}
//                                             className={isExpanded ? 'is-expanded admin-outside-table__open-summary' : undefined}
//                                             {...(isExpanded ? { 'data-outside-open-id': email.id } : {})}
//                                         >
//                                             <td className="admin-outside-table__no">{rowNumber}</td>
//                                             <td className="admin-outside-table__party">
//                                                 <PartyCell
//                                                     party={from}
//                                                     badge={
//                                                         direction === 'sent'
//                                                         || (direction === 'all' && directionBadge === 'sent')
//                                                             ? 'sent'
//                                                             : ''
//                                                     }
//                                                 />
//                                             </td>
//                                             <td className="admin-outside-table__party">
//                                                 <PartyCell
//                                                     party={to}
//                                                     badge={
//                                                         direction === 'received'
//                                                         || (direction === 'all' && directionBadge === 'received')
//                                                             ? 'received'
//                                                             : ''
//                                                     }
//                                                     extraRecipients={extraRecipients}
//                                                 />
//                                             </td>
//                                             <td className="subject" title={email.subject}>{email.subject || '—'}</td>
//                                             {config.showActivity && (
//                                                 <td className="activity">{activityLabel(email.reason)}</td>
//                                             )}
//                                             <td className="date">{displayDate(email.date)}</td>
//                                             <td className="domain" title={email.outsideDomains.join(', ') || email.outsideDomain}>
//                                                 {domainLabel ? (
//                                                     <span className="admin-outside-domain">{domainLabel}</span>
//                                                 ) : '—'}
//                                             </td>
//                                             <td className="view">
//                                                 <button
//                                                     type="button"
//                                                     className="btn hover-link icon-hover-effect admin-outside-view-btn"
//                                                     aria-label={isExpanded ? 'Collapse email' : 'Expand email'}
//                                                     aria-expanded={isExpanded}
//                                                     onClick={() => toggleExpanded(email)}
//                                                 >
//                                                     <img
//                                                         src={isExpanded ? chevronUpIcon : chevronDownIcon}
//                                                         alt=""
//                                                     />
//                                                 </button>
//                                             </td>
//                                         </tr>
//                                     );

//                                     if (!isExpanded) return [summaryRow];

//                                     return [
//                                         summaryRow,
//                                         <tr key={`${email.id}-detail`} className="admin-outside-table__open-detail">
//                                             <td colSpan={colSpan}>
//                                                 <div className="admin-outside-open">
//                                                     <ExpandedPanel
//                                                         email={email}
//                                                         loading={detailLoadingId === email.id}
//                                                         error={detailErrors[email.id] || ''}
//                                                         onDownload={(attachment) => handleDownloadAttachment(email, attachment)}
//                                                     />
//                                                 </div>
//                                             </td>
//                                         </tr>,
//                                     ];
//                                 })
//                             )}
//                         </tbody>
//                     </table>
//                 </div>

//                 <div className="admin-outside-pagination admin-pagination-row">
//                     <div className="admin-outside-pagination__summary" aria-live="polite">
//                         {rangeLabel(mailPage, pageSizeNum, mailTotal)}
//                     </div>
//                     <div className="admin-outside-pagination__controls" aria-label={`${config.label} pagination`}>
//                         <button
//                             type="button"
//                             className="admin-outside-pagination__arrow"
//                             disabled={mailPage <= 1 || emailsLoading}
//                             onClick={() => setMailPage((page) => Math.max(1, page - 1))}
//                             aria-label="Previous page"
//                         >
//                             <InteractiveIcon
//                                 defaultIcon={chevronLeftIconBig}
//                                 hoverIcon={chevronLeftIconBigHover}
//                                 activeIcon=""
//                                 isActive={false}
//                                 alt=""
//                                 className="interactive-icon hover-image"
//                                 renderAs="img"
//                                 tooltip="Previous"
//                             />
//                         </button>
//                         {visibleMailPages.map((item, index) => (
//                             item === 'ellipsis' ? (
//                                 <span key={`ellipsis-${index}`} className="admin-outside-pagination__ellipsis">
//                                     …
//                                 </span>
//                             ) : (
//                                 <button
//                                     key={item}
//                                     type="button"
//                                     className={`admin-outside-pagination__page${mailPage === item ? ' is-active' : ''}`}
//                                     disabled={emailsLoading}
//                                     onClick={() => setMailPage(item)}
//                                     aria-label={`Page ${item}`}
//                                     aria-current={mailPage === item ? 'page' : undefined}
//                                 >
//                                     {item}
//                                 </button>
//                             )
//                         ))}
//                         <button
//                             type="button"
//                             className="admin-outside-pagination__arrow"
//                             disabled={mailPage >= mailTotalPages || mailTotal === 0 || emailsLoading}
//                             onClick={() => setMailPage((page) => Math.min(mailTotalPages, page + 1))}
//                             aria-label="Next page"
//                         >
//                             <InteractiveIcon
//                                 defaultIcon={chevronRightIconBig}
//                                 hoverIcon={chevronRightIconBigHover}
//                                 activeIcon=""
//                                 isActive={false}
//                                 alt=""
//                                 className="interactive-icon hover-image"
//                                 renderAs="img"
//                                 tooltip="Next"
//                             />
//                         </button>
//                     </div>
//                     <div className="admin-outside-pagination__goto">
//                         <input
//                             type="number"
//                             className="admin-outside-pagination__goto-input"
//                             placeholder={String(mailPage)}
//                             min={1}
//                             max={mailTotalPages}
//                             value={goToPage}
//                             onChange={(e) => setGoToPage(e.target.value.replace(/\D/g, ''))}
//                             onKeyDown={(e) => {
//                                 if (e.key === 'Enter') {
//                                     e.preventDefault();
//                                     handleGoToPage();
//                                 }
//                             }}
//                             aria-label={`Go to page (1-${mailTotalPages})`}
//                         />
//                         <button
//                             type="button"
//                             className="admin-outside-pagination__goto-btn"
//                             onClick={handleGoToPage}
//                             disabled={!canGoToPage}
//                             aria-label="Go to page"
//                             title="Go to page"
//                         >
//                             <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
//                                 <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
//                             </svg>
//                         </button>
//                     </div>
//                 </div>
//             </section>
//         </div>
//     );
// };

// export default AdminOutsideMail;




import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import CopyEmail from '@components/ui/email/CopyEmail';
import EmailBody from '@components/ui/email/EmailBody';
import { useFlatpickrMonthDropdown } from '@components/ui/useFlatpickrMonthDropdown';
import chevronDownIcon from '@images/chevron-down-icon.svg';
import chevronLeftIconBig from '@images/chevron-left-icon-big.svg';
import chevronLeftIconBigHover from '@images/chevron-left-icon-big-hover.svg';
import chevronRightIconBig from '@images/chevron-right-icon-big.svg';
import chevronRightIconBigHover from '@images/chevron-right-icon-big-hover.svg';
import chevronUpIcon from '@images/chevron-up-icon.svg';
import dateIcon from '@images/date-icon-16.svg';
import downloadIcon from '@images/arrow-down-tray-icon.svg';
import downloadIconHover from '@images/arrow-down-tray-icon-hover.svg';
import functionIcon from '@images/function-icon.svg';
import functionIconHover from '@images/function-icon-hover.svg';
import pdfIcon from '@images/pdf-image.png';
import docIcon from '@images/doc-image.png';
import xlsIcon from '@images/xls-image.png';
import zipIcon from '@images/zip-image.png';
import defaultIcon from '@images/no-image.png';
import searchIcon from '@images/search-icon.svg';
import {
    adminGetOutOfHoursMail,
    adminGetOutOfHoursMailEmail,
    adminGetOutsideMail,
    adminGetOutsideMailAttachment,
    adminGetOutsideMailEmail,
    type OutsideMailType,
} from '@services/adminService/adminService';
import { downloadBlobFile } from '@services/contact/contactService';
import { formatDate, TimeFormat } from '@utils/dateUtil';
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
    formatBytes,
    formatMailDate,
    mergeOutsideMailDetail,
    normalizeOutsideMail,
    prettyDomain,
    type OutsideMailAttachment,
    type OutsideMailParty,
    type OutsideMailPreview,
} from './OutsideMailDialog';
import RecipientsTooltip from '@components/layout/RecipientsTooltip';
// import SimpleBar from "simplebar-react";

const Flatpickr = lazy(() => import('react-flatpickr'));

const MAIL_PAGE_SIZE_OPTIONS: SingleOption[] = [
    { label: '10', value: '10' },
    { label: '25', value: '25' },
    { label: '50', value: '50' },
    { label: '100', value: '100' },
];

const SEARCH_DELAY_MS = 400;

type MailVariant = 'outside' | 'outOfHours';

const VARIANTS = {
    outside: {
        label: 'External emails',
        emptyMessage: 'No external emails found.',
        loadError: 'External emails could not be loaded.',
        showActivity: false,
        fetchList: adminGetOutsideMail,
        fetchDetail: adminGetOutsideMailEmail,
    },
    outOfHours: {
        label: 'Out-of-hours emails',
        emptyMessage: 'No out-of-hours emails found.',
        loadError: 'Out-of-hours emails could not be loaded.',
        showActivity: true,
        fetchList: adminGetOutOfHoursMail,
        fetchDetail: adminGetOutOfHoursMailEmail,
    },
} as const;

const activityLabel = (reason: string): string => {
    const normalized = reason.trim().toLowerCase();
    if (normalized === 'outside_window') return 'Out-of-Hours';
    if (normalized === 'non_working_day') return 'Non-working day';
    if (!normalized) return '—';
    const text = normalized.replace(/_/g, ' ');
    return text.charAt(0).toUpperCase() + text.slice(1);
};

const apiErrorMessage = (response: any, fallback: string): string =>
    response?.data?.error
    || response?.data?.message
    || response?.message
    || response?.error
    || fallback;

const toApiDate = (date: Date): string => formatDate(date, TimeFormat.YYYYMMDD) as string;

const parseApiDate = (value: string): Date | null => {
    if (!value) return null;
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
};

const datesFromApiBounds = (start: string, end: string): Date[] => {
    const startDate = parseApiDate(start);
    const endDate = parseApiDate(end);
    if (startDate && endDate) return [startDate, endDate];
    if (startDate) return [startDate];
    if (endDate) return [endDate];
    return [];
};

const splitValues = (value: string): string[] =>
    value
        .split(/[\s,;]+/)
        .map((item) => item.trim())
        .filter(Boolean);

const uniqueValues = (values: string[]): string[] => {
    const seen = new Set<string>();
    const next: string[] = [];
    for (const value of values) {
        const key = value.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(value);
    }
    return next;
};

const displayDate = (value: string | null): string => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    }).format(date);
};

const rangeLabel = (page: number, limit: number, total: number): string => {
    const start = total === 0 ? 0 : (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);
    return `${start}–${end} of ${total}`;
};

const getVisiblePages = (current: number, totalPages: number): Array<number | 'ellipsis'> => {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    if (current <= 4) {
        return [1, 2, 3, 4, 'ellipsis', totalPages];
    }
    if (current >= totalPages - 3) {
        return [1, 'ellipsis', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', totalPages];
};

const partyDisplayName = (party: OutsideMailParty | undefined, fallback = ''): string => {
    if (!party) return fallback || '—';
    return party.name || party.email.split('@')[0] || party.email || fallback || '—';
};

const firstParty = (list: OutsideMailParty[], fallbackText: string): OutsideMailParty => {
    if (list[0]) return list[0];
    const emailMatch = fallbackText.match(/<([^>]+)>/);
    const email = (emailMatch?.[1] || fallbackText).trim();
    const nameMatch = fallbackText.match(/^(.*?)\s*</);
    const name = nameMatch?.[1]?.trim() || '';
    return { name, email };
};

const attachmentIcon = (filename: string): string => {
    const extension = filename.split('.').pop()?.toLowerCase() || '';
    if (extension === 'pdf') return pdfIcon;
    if (['doc', 'docx', 'rtf', 'txt'].includes(extension)) return docIcon;
    if (['xls', 'xlsx', 'csv'].includes(extension)) return xlsIcon;
    if (['zip', 'rar', '7z'].includes(extension)) return zipIcon;
    return defaultIcon;
};

const looksLikeHtml = (value: string): boolean => /<\/?[a-z][\s\S]*>/i.test(value);

type FilterChip = {
    key: string;
    label: string;
    onRemove: () => void;
};

type FilterChipGroup = {
    key: string;
    label: string;
    chips: FilterChip[];
};

const PartyCell = ({
    party,
    badge,
    extraRecipients = [],
}: {
    party: OutsideMailParty;
    badge?: 'sent' | 'received' | '';
    extraRecipients?: OutsideMailParty[];
}) => {
    const name = partyDisplayName(party);
    const initial = (name || party.email || '?').charAt(0).toUpperCase();
    return (
        <div className="admin-outside-party">
            <span className="mail-profile-label admin-outside-party__avatar">{initial}</span>
            <span className="admin-outside-party__text">
                <span className="admin-outside-party__name-row">
                    <span className="admin-outside-party__name" title={name}>{name}</span>
                    {badge === 'sent' && <span className="admin-outside-badge admin-outside-badge--sent">Sent</span>}
                    {badge === 'received' && (
                        <span className="admin-outside-badge admin-outside-badge--received">Received</span>
                    )}
                </span>
                <span className="admin-outside-party__email-row">
                    <span className="admin-outside-party__email" title={party.email}>{party.email || '—'}</span>
                    {extraRecipients.length > 0 && (
                        <RecipientsTooltip
                            recipients={extraRecipients}
                            variant="dark"
                            className="admin-outside-party__extra"
                            tooltipClassName="external-mail-tip"
                        >
                            {/* Yahan apna HTML rakho */}
                            <span className="detail-tip-recipients-label">Other recipients ({extraRecipients.length})</span>
                            <ul className="detail-tip-admin-outside-list">
                                {extraRecipients.map((recipient, index) => {
                                    const recipientName = partyDisplayName(recipient);
                                    return (
                                        <li key={`${recipient.email}-${index}`} className="detail-tip-admin-outside-item">
                                            {recipientName && recipientName !== recipient.email && (
                                                <span className="detail-tip-admin-outside-name">{recipientName}</span>
                                            )}
                                            <span className="detail-tip-admin-outside-email">{recipient.email || recipientName}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </RecipientsTooltip>
                    )}
                </span>
            </span>
        </div>
    );
};

const toRecipientItems = (parties: OutsideMailParty[]) =>
    parties
        .filter((party) => party.email || party.name)
        .map((party) => ({
            name: partyDisplayName(party),
            email: party.email || party.name || '',
        }));

const PREVIEW_VISIBLE_RECIPIENTS = 2;

const RecipientChip = ({
    name,
    email,
}: {
    name: string;
    email: string;
}) => {
    const initial = (name || email || '?').charAt(0).toUpperCase();
    return (
        <div className="from-cc-details position-relative">
            <span className="email-address">{email || name}</span>
            <CopyEmail name={name || email} email={email} initial={initial} />
        </div>
    );
};

const ExpandedPanel = ({
    email,
    loading,
    error,
    onDownload,
}: {
    email: OutsideMailPreview;
    loading: boolean;
    error: string;
    onDownload: (attachment: OutsideMailAttachment) => void;
}) => {
    const [recipientsExpanded, setRecipientsExpanded] = useState(false);
    const from = firstParty(email.fromList, email.from);
    const fromName = partyDisplayName(from);
    const fromEmail = from.email || '';
    const fromInitial = (fromName || fromEmail || '?').charAt(0).toUpperCase();
    const toRecipients = toRecipientItems(
        email.toList.length
            ? email.toList
            : (email.to ? [firstParty([], email.to)] : []),
    );
    const ccRecipients = toRecipientItems(email.ccList);
    const bccRecipients = toRecipientItems(email.bccList);
    const hasCc = ccRecipients.length > 0;
    const hasBcc = bccRecipients.length > 0;
    const hasMoreRecipients = toRecipients.length > PREVIEW_VISIBLE_RECIPIENTS || hasCc || hasBcc;
    const visibleToRecipients = recipientsExpanded
        ? toRecipients
        : toRecipients.slice(0, PREVIEW_VISIBLE_RECIPIENTS);
    const htmlBody = email.body && looksLikeHtml(email.body) ? email.body : '';
    const plainBody = email.bodyText || (!htmlBody ? email.body : '');
    const totalAttachmentBytes = email.attachments.reduce((sum, item) => sum + (item.size || 0), 0);

    const toggleRecipients = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        setRecipientsExpanded((open) => !open);
    };

    const DropToggleButton = ({
        expanded,
        labelExpand,
        labelCollapse,
    }: {
        expanded: boolean;
        labelExpand: string;
        labelCollapse: string;
    }) => (
        <button
            type="button"
            className={`admin-outside-expand__drop-btn${expanded ? ' is-expanded' : ''}`}
            onClick={toggleRecipients}
            aria-label={expanded ? labelCollapse : labelExpand}
            aria-expanded={expanded}
        >
            <img src={expanded ? chevronUpIcon : chevronDownIcon} alt="" />
        </button>
    );

    const renderRecipientRow = (
        label: string,
        recipients: Array<{ name: string; email: string }>,
        showToggle: boolean,
    ) => (
        <div className="mail-details-information-details-box d-flex align-items-start m-0">
            <span className="label-sm flex-shrink-0">{label}</span>
            <div className="d-flex align-items-center flex-wrap flex-grow-1 tomail-list" style={{ minWidth: 0 }}>
                {recipients.length === 0 ? (
                    <span className="admin-outside-expand__empty">—</span>
                ) : (
                    recipients.map((recipient, index) => (
                        <RecipientChip
                            key={`${label}-${recipient.email}-${index}`}
                            name={recipient.name}
                            email={recipient.email}
                        />
                    ))
                )}
                {showToggle && (
                    <DropToggleButton
                        expanded={recipientsExpanded}
                        labelExpand="Show more recipients"
                        labelCollapse="Hide extra recipients"
                    />
                )}
            </div>
        </div>
    );

    return (
        <div className="admin-outside-expand">
            <h4 className="admin-outside-expand__subject">{email.subject || '(No subject)'}</h4>

            <div className="mail-message-send--information-details-box admin-outside-expand__meta">
                <div className="d-block">
                    <div className="mail-details-information-details-box d-flex align-items-start justify-content-between">
                        <div className="d-flex align-items-center justify-content-between position-relative profile-main-box">
                            <span className="label-sm">From</span>
                            <div className="d-flex align-items-center profile-section">
                                <span className="mail-profile-label ms-0">{fromInitial}</span>
                                <div className="d-block">
                                    <span className="mail-profile-name d-block">{fromName}</span>
                                    <span className="mail-profile-id d-block">{fromEmail || '—'}</span>
                                </div>
                            </div>
                            <CopyEmail name={fromName} email={fromEmail} initial={fromInitial} />
                        </div>

                        <span className="info-received-details d-block">
                            {formatMailDate(email.date, 'full')}
                        </span>
                    </div>

                    <div className="d-flex align-items-end justify-content-between cc-bcc-to-info">
                        <div className="d-block" style={{ minWidth: 0, flex: 1 }}>
                            {renderRecipientRow(
                                'To',
                                visibleToRecipients,
                                hasMoreRecipients && (!recipientsExpanded || (!hasCc && !hasBcc)),
                            )}

                            {recipientsExpanded && hasCc && renderRecipientRow(
                                'CC',
                                ccRecipients,
                                !hasBcc,
                            )}

                            {recipientsExpanded && hasBcc && renderRecipientRow(
                                'BCC',
                                bccRecipients,
                                true,
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="admin-outside-expand__body">
                {loading ? (
                    <div className="admin-outside-expand__status d-flex justify-content-center align-items-center py-3">
                        <div style={{ width: 28, height: 28, border: '3px solid #e0e0e0', borderTop: '3px solid #0097ef', borderRadius: '50%', animation: 'spin 0.75s linear infinite' }} />
                    </div>
                ) : htmlBody ? (
                    <EmailBody html={htmlBody} />
                ) : plainBody ? (
                    <p className="admin-outside-expand__plain">{plainBody}</p>
                ) : (
                    <p className="admin-outside-expand__status">
                        {error || 'This email has no message body.'}
                    </p>
                )}
            </div>

            {email.attachments.length > 0 && (
                <div className="admin-outside-expand__attachments application-attachments-box no-border">
                    <div className="admin-outside-expand__attachments-head application-attachments-header">
                        <div className="sm-name">
                            {email.attachments.length} Attachment{email.attachments.length === 1 ? '' : 's'}
                            <span className="space-size ms-2">{formatBytes(totalAttachmentBytes)}</span>
                        </div>
                    </div>
                    <div className="attachments-pdf-box-main d-flex align-items-start flex-wrap">
                        {email.attachments.map((attachment) => {
                            const extension = (attachment.filename.split('.').pop() || 'file').toUpperCase();
                            return (
                                <div
                                    key={attachment.id}
                                    className="attachments-pdf-box admin-outside-attachment-card"
                                    title={attachment.filename}
                                >
                                    <div className="attachments-img-box">
                                        <img
                                            className="attachments-img-box-img"
                                            src={attachmentIcon(attachment.filename)}
                                            alt=""
                                        />
                                        <div className="attachments-pdf-download">
                                            <button
                                                type="button"
                                                className="hover-link single-icon"
                                                onClick={() => onDownload(attachment)}
                                                aria-label={`Download ${attachment.filename}`}
                                            >
                                                <InteractiveIcon
                                                    defaultIcon={downloadIcon}
                                                    hoverIcon={downloadIconHover}
                                                    activeIcon=""
                                                    isActive={false}
                                                    alt=""
                                                    className="interactive-icon hover-image"
                                                    renderAs="img"
                                                    tooltip="Download"
                                                />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="admin-outside-attachment-card__caption">
                                        <div className="admin-outside-attachment-card__name" title={attachment.filename}>
                                            {attachment.filename}
                                        </div>
                                        <div className="space-size">
                                            {extension}
                                            {' · '}
                                            {formatBytes(attachment.size)}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

const AdminOutsideMail = ({ variant = 'outside' }: { variant?: MailVariant }) => {
    const config = VARIANTS[variant];
    const colSpan = config.showActivity ? 8 : 7;
    const [direction, setDirection] = useState<OutsideMailType>('all');
    const [emails, setEmails] = useState<OutsideMailPreview[]>([]);
    const [emailsLoading, setEmailsLoading] = useState(true);
    const [emailError, setEmailError] = useState('');
    const [notConfiguredMessage, setNotConfiguredMessage] = useState('');
    const [mailSearch, setMailSearch] = useState('');
    const [mailQuery, setMailQuery] = useState('');
    const [mailDomainDraft, setMailDomainDraft] = useState('');
    const [mailFromDraft, setMailFromDraft] = useState('');
    const [mailToDraft, setMailToDraft] = useState('');
    const [mailDateRangeDraft, setMailDateRangeDraft] = useState<Date[]>([]);
    const [mailDomains, setMailDomains] = useState<string[]>([]);
    const [mailFromAddresses, setMailFromAddresses] = useState<string[]>([]);
    const [mailToAddresses, setMailToAddresses] = useState<string[]>([]);
    const [mailStartDate, setMailStartDate] = useState('');
    const [mailEndDate, setMailEndDate] = useState('');
    const [mailFilterError, setMailFilterError] = useState('');
    const [isMailFilterOpen, setIsMailFilterOpen] = useState(false);
    const [pageSize, setPageSize] = useState(MAIL_PAGE_SIZE_OPTIONS[0].value);
    const [mailPage, setMailPage] = useState(1);
    const [mailTotal, setMailTotal] = useState(0);
    const [goToPage, setGoToPage] = useState('');
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
    const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
    const mailQueryRef = useRef(mailQuery);
    const mailFilterRef = useRef<HTMLDivElement | null>(null);
    const tableScrollRef = useRef<HTMLDivElement | null>(null);
    const mountMailFilterMonthDropdown = useFlatpickrMonthDropdown(0);
    const mountMailFilterMonthDropdownRef = useRef(mountMailFilterMonthDropdown);
    mountMailFilterMonthDropdownRef.current = mountMailFilterMonthDropdown;

    const scrollExpandedIntoView = (emailId: string) => {
        const container = tableScrollRef.current;
        if (!container) return;
        const summaryRow = container.querySelector(
            `tr[data-outside-open-id="${CSS.escape(emailId)}"]`,
        ) as HTMLElement | null;
        if (!summaryRow) return;
        const detailRow = summaryRow.nextElementSibling as HTMLElement | null;
        const topEl = summaryRow;
        const bottomEl = detailRow?.classList.contains('admin-outside-table__open-detail')
            ? detailRow
            : summaryRow;

        const containerRect = container.getBoundingClientRect();
        const topRect = topEl.getBoundingClientRect();
        const bottomRect = bottomEl.getBoundingClientRect();
        const bottomGap = 8;
        const overflowBottom = bottomRect.bottom - (containerRect.bottom - bottomGap);

        // Enough space below the row — keep position and open preview downward.
        if (overflowBottom <= 2) return;

        // Only for bottom rows: scroll up just enough to fit the preview.
        const maxUp = Math.max(0, topRect.top - containerRect.top - 8);
        const delta = Math.min(overflowBottom, maxUp);
        if (delta < 2) return;
        container.scrollBy({ top: delta, behavior: 'smooth' });
    };

    const mailFilterDateOptions = useMemo(() => ({
        mode: 'range' as const,
        dateFormat: 'd-m-Y',
        allowInput: true,
        closeOnSelect: false,
        onReady: (_dates: Date[], _str: string, instance: any) => {
            mountMailFilterMonthDropdownRef.current(instance);
        },
    }), []);

    mailQueryRef.current = mailQuery;

    const hasMailFilters = mailDomains.length > 0
        || mailFromAddresses.length > 0
        || mailToAddresses.length > 0
        || !!mailStartDate
        || !!mailEndDate;
    const pageSizeNum = Number(pageSize) || 10;
    const mailTotalPages = Math.max(1, Math.ceil(mailTotal / pageSizeNum) || 1);
    const visibleMailPages = useMemo(
        () => getVisiblePages(mailPage, mailTotalPages),
        [mailPage, mailTotalPages],
    );
    const goToPageNum = parseInt(goToPage, 10);
    const canGoToPage = Number.isInteger(goToPageNum)
        && goToPageNum >= 1
        && goToPageNum <= mailTotalPages
        && mailTotal > 0
        && !emailsLoading;

    const handleGoToPage = () => {
        if (!canGoToPage) return;
        setMailPage(goToPageNum);
        setGoToPage('');
    };

    useEffect(() => {
        const handle = setTimeout(() => {
            const next = mailSearch.trim();
            if (mailQueryRef.current === next) return;
            setMailPage(1);
            setMailQuery(next);
        }, SEARCH_DELAY_MS);
        return () => clearTimeout(handle);
    }, [mailSearch]);

    useEffect(() => {
        if (!isMailFilterOpen) return;
        const onPointerDown = (event: globalThis.MouseEvent) => {
            const target = event.target as Element | null;
            if (!target) return;
            if (target.closest('.flatpickr-calendar')) return;
            if (!mailFilterRef.current?.contains(target)) {
                setIsMailFilterOpen(false);
            }
        };
        document.addEventListener('mousedown', onPointerDown);
        return () => document.removeEventListener('mousedown', onPointerDown);
    }, [isMailFilterOpen]);

    useEffect(() => {
        let cancelled = false;

        const loadEmails = async () => {
            setEmailsLoading(true);
            setEmailError('');
            setNotConfiguredMessage('');
            try {
                const response = await config.fetchList({
                    type: direction,
                    search: mailQuery,
                    domains: mailDomains,
                    fromAddresses: mailFromAddresses,
                    toAddresses: mailToAddresses,
                    startDate: mailStartDate || undefined,
                    endDate: mailEndDate || undefined,
                    page: mailPage,
                    limit: pageSizeNum,
                });

                if (cancelled) return;

                if (response?.statusCode && response.statusCode !== 200) {
                    setEmails([]);
                    setMailTotal(0);
                    setEmailError(apiErrorMessage(response, config.loadError));
                    return;
                }

                const payload = response?.data ?? {};
                if (payload.configured === false) {
                    setNotConfiguredMessage(payload.message || 'Standard hours are not configured.');
                }
                const nextEmails = (Array.isArray(payload.emails) ? payload.emails : [])
                    .map((item: any, index: number) => normalizeOutsideMail(item, index));
                const total = Number(payload.total ?? nextEmails.length) || 0;
                setEmails(nextEmails);
                setMailTotal(total);
                setExpandedId(null);

                const maxPage = Math.max(1, Math.ceil(total / pageSizeNum) || 1);
                if (mailPage > maxPage) setMailPage(maxPage);
            } catch (error) {
                console.error('Failed to load mail list', error);
                if (!cancelled) {
                    setEmails([]);
                    setMailTotal(0);
                    setEmailError(config.loadError);
                }
            } finally {
                if (!cancelled) setEmailsLoading(false);
            }
        };

        loadEmails();
        return () => {
            cancelled = true;
        };
    }, [
        config,
        direction,
        mailQuery,
        mailDomains,
        mailFromAddresses,
        mailToAddresses,
        mailStartDate,
        mailEndDate,
        mailPage,
        pageSizeNum,
    ]);

    const clearMailFiltersState = () => {
        setMailDomainDraft('');
        setMailFromDraft('');
        setMailToDraft('');
        setMailDateRangeDraft([]);
        setMailDomains([]);
        setMailFromAddresses([]);
        setMailToAddresses([]);
        setMailStartDate('');
        setMailEndDate('');
        setMailFilterError('');
        setIsMailFilterOpen(false);
    };

    const changeDirection = (next: OutsideMailType) => {
        if (next === direction) return;
        setDirection(next);
        setMailPage(1);
    };

    const handlePageSizeChange = (value: string | null) => {
        if (!value || value === pageSize) return;
        setPageSize(value);
        setMailPage(1);
    };

    const syncMailFilterDraft = () => {
        setMailDomainDraft(mailDomains.join(', '));
        setMailFromDraft(mailFromAddresses.join(', '));
        setMailToDraft(mailToAddresses.join(', '));
        setMailDateRangeDraft(datesFromApiBounds(mailStartDate, mailEndDate));
        setMailFilterError('');
    };

    const toggleMailFilter = () => {
        if (isMailFilterOpen) {
            setIsMailFilterOpen(false);
            return;
        }
        syncMailFilterDraft();
        setIsMailFilterOpen(true);
    };

    const resetMailFilters = () => {
        clearMailFiltersState();
        setMailPage(1);
    };

    const applyMailFilters = () => {
        const nextDomains = uniqueValues(splitValues(mailDomainDraft));
        const nextFrom = uniqueValues(splitValues(mailFromDraft));
        const nextTo = uniqueValues(splitValues(mailToDraft));
        const dates = mailDateRangeDraft.filter((date) => date instanceof Date && !Number.isNaN(date.getTime()));

        let nextStart = '';
        let nextEnd = '';
        if (dates.length === 1) {
            nextStart = toApiDate(dates[0]);
        } else if (dates.length >= 2) {
            nextStart = toApiDate(dates[0]);
            nextEnd = toApiDate(dates[1]);
        }

        if (nextStart && nextEnd && nextStart > nextEnd) {
            setMailFilterError('Start date cannot be after end date.');
            return;
        }

        setMailFilterError('');
        setMailDomains(nextDomains);
        setMailFromAddresses(nextFrom);
        setMailToAddresses(nextTo);
        setMailStartDate(nextStart);
        setMailEndDate(nextEnd);
        setMailPage(1);
        setIsMailFilterOpen(false);
    };

    const filterChipGroups = useMemo<FilterChipGroup[]>(() => {
        const groups: FilterChipGroup[] = [];
        const listGroup = (
            key: string,
            label: string,
            values: string[],
            setValues: (update: (current: string[]) => string[]) => void,
            display: (value: string) => string = (value) => value,
        ) => {
            if (!values.length) return;
            groups.push({
                key,
                label,
                chips: values.map((value) => ({
                    key: `${key}:${value.toLowerCase()}`,
                    label: display(value),
                    onRemove: () => {
                        setValues((current) => current.filter((item) => item.toLowerCase() !== value.toLowerCase()));
                        setMailPage(1);
                    },
                })),
            });
        };
        listGroup('domain', 'Domain', mailDomains, setMailDomains, prettyDomain);
        listGroup('to', 'To', mailToAddresses, setMailToAddresses);
        listGroup('from', 'From', mailFromAddresses, setMailFromAddresses);
        if (mailStartDate || mailEndDate) {
            const startLabel = mailStartDate
                ? formatDate(parseApiDate(mailStartDate) || new Date(mailStartDate), TimeFormat.DD_MM_YYYY)
                : '';
            const endLabel = mailEndDate
                ? formatDate(parseApiDate(mailEndDate) || new Date(mailEndDate), TimeFormat.DD_MM_YYYY)
                : '';
            const dateLabel = startLabel && endLabel
                ? `${startLabel} to ${endLabel}`
                : String(startLabel || endLabel);
            groups.push({
                key: 'date',
                label: 'Date',
                chips: [{
                    key: `date:${mailStartDate}:${mailEndDate}`,
                    label: dateLabel,
                    onRemove: () => {
                        setMailStartDate('');
                        setMailEndDate('');
                        setMailDateRangeDraft([]);
                        setMailPage(1);
                    },
                }],
            });
        }
        return groups;
    }, [mailDomains, mailFromAddresses, mailToAddresses, mailStartDate, mailEndDate]);

    const loadEmailDetail = async (email: OutsideMailPreview) => {
        if (email.body || email.bodyText) return;
        setDetailLoadingId(email.id);
        setDetailErrors((current) => {
            const next = { ...current };
            delete next[email.id];
            return next;
        });
        try {
            const response = await config.fetchDetail(email.user?.id, email.id);
            if (response?.statusCode && response.statusCode !== 200) {
                setDetailErrors((current) => ({
                    ...current,
                    [email.id]: apiErrorMessage(response, 'The message body could not be loaded.'),
                }));
                return;
            }
            const payload = response?.data ?? {};
            const raw = payload.email ?? payload;
            if (!raw || typeof raw !== 'object') {
                setDetailErrors((current) => ({
                    ...current,
                    [email.id]: 'The message body could not be loaded.',
                }));
                return;
            }
            const detail = normalizeOutsideMail(raw);
            setEmails((current) => current.map((item) => (
                item.id === email.id ? mergeOutsideMailDetail(item, detail) : item
            )));
        } catch (error) {
            console.error('Failed to load mail detail', error);
            setDetailErrors((current) => ({
                ...current,
                [email.id]: 'The message body could not be loaded.',
            }));
        } finally {
            setDetailLoadingId((current) => (current === email.id ? null : current));
        }
    };

    useEffect(() => {
        if (!expandedId) return;
        let cancelled = false;
        const timers: number[] = [];
        const run = () => {
            if (cancelled) return;
            scrollExpandedIntoView(expandedId);
        };
        const frame = window.requestAnimationFrame(() => {
            run();
            timers.push(window.setTimeout(run, 80));
            timers.push(window.setTimeout(run, 240));
        });
        return () => {
            cancelled = true;
            window.cancelAnimationFrame(frame);
            timers.forEach((timer) => window.clearTimeout(timer));
        };
    }, [expandedId, detailLoadingId, emails]);

    const toggleExpanded = (email: OutsideMailPreview) => {
        if (expandedId === email.id) {
            setExpandedId(null);
            return;
        }
        setExpandedId(email.id);
        void loadEmailDetail(email);
    };

    const handleDownloadAttachment = async (email: OutsideMailPreview, attachment: OutsideMailAttachment) => {
        const userId = email.user?.id;
        if (!userId) {
            setDetailErrors((current) => ({
                ...current,
                [email.id]: 'Attachment owner is missing for download.',
            }));
            return;
        }
        const result = await adminGetOutsideMailAttachment({
            userId,
            id: email.id,
            attachmentId: attachment.id,
        });
        if (!result.success || !result.blob) {
            setDetailErrors((current) => ({
                ...current,
                [email.id]: result.message || 'Attachment download failed.',
            }));
            return;
        }
        downloadBlobFile(result.blob, attachment.filename || 'attachment');
    };

    const emptyCopy = notConfiguredMessage
        || (mailQuery || hasMailFilters ? 'No emails match this search.' : config.emptyMessage);

    return (
        <div className="admin-outside-mail admin-outside-mail--external">
            <section className="admin-outside-mail__detail admin-outside-mail__detail--full">
                <div className="admin-outside-mail__toolbar">
                    <div className="admin-outside-mail__toolbar-start">
                        <div className="admin-outside-mail__tabs" role="tablist" aria-label={config.label}>
                            {([
                                ['all', 'All'],
                                ['sent', 'Sent'],
                                ['received', 'Received'],
                            ] as const).map(([value, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    role="tab"
                                    aria-selected={direction === value}
                                    className={`admin-outside-mail__tab ${direction === value ? 'active' : ''}`}
                                    onClick={() => changeDirection(value)}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <div className="admin-outside-mail__email-search admin-outside-mail__email-search--filter" ref={mailFilterRef}>
                            <img src={searchIcon} alt="" />
                            <input
                                type="search"
                                className="form-control"
                                placeholder="Search"
                                value={mailSearch}
                                onChange={(event) => setMailSearch(event.target.value)}
                            />
                            <button
                                type="button"
                                className={`btn btnic btn-grey dropdown-toggle t-filter-btn hover-link admin-rule-user-filter-btn${isMailFilterOpen || hasMailFilters ? ' active' : ''}`}
                                onClick={toggleMailFilter}
                                aria-expanded={isMailFilterOpen}
                                aria-label="Show search options"
                            >
                                <InteractiveIcon
                                    defaultIcon={functionIcon}
                                    hoverIcon={functionIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="interactive-icon hover-image"
                                    renderAs="img"
                                    tooltip="Show search options"
                                />
                            </button>
                            <div className={`dropdown-menu more-list admin-rule-user-filter-menu admin-rule-mail-filter-menu${isMailFilterOpen ? ' show' : ''}`}>
                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        applyMailFilters();
                                    }}
                                >
                                    <div className="filter-body">
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="outside-mail-domain-filter">Domain</label>
                                            <div className="input-control">
                                                <input
                                                    id="outside-mail-domain-filter"
                                                    type="search"
                                                    className="form-control"
                                                    placeholder="e.g. gmail.com, yahoo.com"
                                                    value={mailDomainDraft}
                                                    onChange={(event) => setMailDomainDraft(event.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="outside-mail-from-filter">From</label>
                                            <div className="input-control">
                                                <input
                                                    id="outside-mail-from-filter"
                                                    type="search"
                                                    className="form-control"
                                                    placeholder="Sender email(s)"
                                                    value={mailFromDraft}
                                                    onChange={(event) => setMailFromDraft(event.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="outside-mail-to-filter">To</label>
                                            <div className="input-control">
                                                <input
                                                    id="outside-mail-to-filter"
                                                    type="search"
                                                    className="form-control"
                                                    placeholder="Recipient email(s)"
                                                    value={mailToDraft}
                                                    onChange={(event) => setMailToDraft(event.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group form-row">
                                            <label className="control-label">Date</label>
                                            <div className="input-icon-add">
                                                <img src={dateIcon} alt="" className="input-icon-1" />
                                                <Suspense fallback={<input className="form-control" placeholder="Loading date picker..." readOnly />}>
                                                    <Flatpickr
                                                        value={mailDateRangeDraft}
                                                        onChange={(dates, _dateStr, instance) => {
                                                            setMailDateRangeDraft(dates);
                                                            if (dates.length === 2) instance.close();
                                                        }}
                                                        options={mailFilterDateOptions}
                                                        className="form-control DateRangePickerStaticTop"
                                                        placeholder="Select date range"
                                                    />
                                                </Suspense>
                                            </div>
                                        </div>
                                        {mailFilterError && (
                                            <p className="admin-rule-user-filter-error">{mailFilterError}</p>
                                        )}
                                    </div>
                                    <div className="filter-footer">
                                        <button type="button" className="btn-new" onClick={resetMailFilters}>Reset</button>
                                        <button type="submit" className="btn-new btn-new-bg">Search</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                    <div className="admin-outside-mail__toolbar-end">
                        <div className="admin-page-size">
                            <div className="input-control" style={{ width: '68px' }}>
                                <Select2Wrapper
                                    value={pageSize}
                                    onChange={handlePageSizeChange}
                                    options={MAIL_PAGE_SIZE_OPTIONS}
                                    placeholder="10"
                                    isMulti={false}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {filterChipGroups.length > 0 && (
                    <div className="admin-outside-mail__chips">
                        {filterChipGroups.map((group) => (
                            <div key={group.key} className="admin-outside-filter-group">
                                <span className="admin-outside-filter-group__label">{group.label}:</span>
                                {group.chips.map((chip) => (
                                    <button
                                        key={chip.key}
                                        type="button"
                                        className="admin-outside-filter-chip"
                                        onClick={chip.onRemove}
                                        aria-label={`Remove ${group.label} filter ${chip.label}`}
                                    >
                                        <span>{chip.label}</span>
                                        <span className="admin-outside-filter-chip__close" aria-hidden="true">×</span>
                                    </button>
                                ))}
                            </div>
                        ))}
                        <button
                            type="button"
                            className="admin-outside-filter-chip admin-outside-filter-chip--clear"
                            onClick={resetMailFilters}
                        >
                            Clear All
                        </button>
                    </div>
                )}

                <div className="admin-outside-mail__table-scroll" ref={tableScrollRef}>
                    <table className="admin-outside-table admin-outside-table--external">
                        <colgroup>
                            <col className="admin-outside-col-no" />
                            <col className="admin-outside-col-from" />
                            <col className="admin-outside-col-to" />
                            <col className="admin-outside-col-subject" />
                            {config.showActivity && <col className="admin-outside-col-activity" />}
                            <col className="admin-outside-col-date" />
                            <col className="admin-outside-col-domain" />
                            <col className="admin-outside-col-view" />
                        </colgroup>
                        <thead>
                            <tr>
                                <th><span className="admin-outside-table__head-label">No.</span></th>
                                <th><span className="admin-outside-table__head-label">From <span className="table-th-text-separation-cross">/</span> Sender</span></th>
                                <th><span className="admin-outside-table__head-label">To <span className="table-th-text-separation-cross">/</span> Recipient(s)</span></th>
                                <th><span className="admin-outside-table__head-label">Subject</span></th>
                                {config.showActivity && (
                                    <th><span className="admin-outside-table__head-label">Activity Type</span></th>
                                )}
                                <th><span className="admin-outside-table__head-label">Date</span></th>
                                <th><span className="admin-outside-table__head-label">Outside domain</span></th>
                                <th ><span className="admin-outside-table__head-label"> </span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {emailsLoading ? (
                                <tr>
                                    <td colSpan={colSpan} className="admin-outside-table__status">
                                        <div style={{ width: 28, height: 28, border: '3px solid #e0e0e0', borderTop: '3px solid #0097ef', borderRadius: '50%', animation: 'spin 0.75s linear infinite', margin: '0 auto' }} />
                                    </td>
                                </tr>
                            ) : emailError ? (
                                <tr>
                                    <td colSpan={colSpan} className="admin-outside-table__status">{emailError}</td>
                                </tr>
                            ) : emails.length === 0 ? (
                                <tr>
                                    <td colSpan={colSpan} className="admin-outside-table__status">{emptyCopy}</td>
                                </tr>
                            ) : (
                                emails.flatMap((email, index) => {
                                    const from = firstParty(email.fromList, email.from);
                                    const to = firstParty(email.toList, email.to);
                                    const extraRecipients = email.toList.slice(1);
                                    const domainLabel = prettyDomain(email.outsideDomains[0] || email.outsideDomain.split(',')[0] || '');
                                    const rowNumber = (mailPage - 1) * pageSizeNum + index + 1;
                                    const isExpanded = expandedId === email.id;
                                    const directionBadge = email.direction || email.type;

                                    const summaryRow = (
                                        <tr
                                            key={email.id}
                                            className={isExpanded ? 'is-expanded admin-outside-table__open-summary' : undefined}
                                            {...(isExpanded ? { 'data-outside-open-id': email.id } : {})}
                                        >
                                            <td className="admin-outside-table__no">{rowNumber}</td>
                                            <td className="admin-outside-table__party">
                                                <PartyCell
                                                    party={from}
                                                    badge={
                                                        direction === 'sent'
                                                        || (direction === 'all' && directionBadge === 'sent')
                                                            ? 'sent'
                                                            : ''
                                                    }
                                                />
                                            </td>
                                            <td className="admin-outside-table__party">
                                                <PartyCell
                                                    party={to}
                                                    badge={
                                                        direction === 'received'
                                                        || (direction === 'all' && directionBadge === 'received')
                                                            ? 'received'
                                                            : ''
                                                    }
                                                    extraRecipients={extraRecipients}
                                                />
                                            </td>
                                            <td className="subject" title={email.subject}>{email.subject || '—'}</td>
                                            {config.showActivity && (
                                                <td className="activity">{activityLabel(email.reason)}</td>
                                            )}
                                            <td className="date">{displayDate(email.date)}</td>
                                            <td className="domain" title={email.outsideDomains.join(', ') || email.outsideDomain}>
                                                {domainLabel ? (
                                                    <span className="admin-outside-domain">{domainLabel}</span>
                                                ) : '—'}
                                            </td>
                                            <td className="view">
                                                <button
                                                    type="button"
                                                    className="btn hover-link icon-hover-effect admin-outside-view-btn"
                                                    aria-label={isExpanded ? 'Collapse email' : 'Expand email'}
                                                    aria-expanded={isExpanded}
                                                    onClick={() => toggleExpanded(email)}
                                                >
                                                    <img
                                                        src={isExpanded ? chevronUpIcon : chevronDownIcon}
                                                        alt=""
                                                    />
                                                </button>
                                            </td>
                                        </tr>
                                    );

                                    if (!isExpanded) return [summaryRow];

                                    return [
                                        summaryRow,
                                        <tr key={`${email.id}-detail`} className="admin-outside-table__open-detail">
                                            <td colSpan={colSpan}>
                                                <div className="admin-outside-open">
                                                    <ExpandedPanel
                                                        email={email}
                                                        loading={detailLoadingId === email.id}
                                                        error={detailErrors[email.id] || ''}
                                                        onDownload={(attachment) => handleDownloadAttachment(email, attachment)}
                                                    />
                                                </div>
                                            </td>
                                        </tr>,
                                    ];
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="admin-outside-pagination admin-pagination-row">
                    <div className="admin-outside-pagination__summary" aria-live="polite">
                        {rangeLabel(mailPage, pageSizeNum, mailTotal)}
                    </div>
                    <div className="admin-outside-pagination__controls" aria-label={`${config.label} pagination`}>
                        <button
                            type="button"
                            className="admin-outside-pagination__arrow"
                            disabled={mailPage <= 1 || emailsLoading}
                            onClick={() => setMailPage((page) => Math.max(1, page - 1))}
                            aria-label="Previous page"
                        >
                            <InteractiveIcon
                                defaultIcon={chevronLeftIconBig}
                                hoverIcon={chevronLeftIconBigHover}
                                activeIcon=""
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image"
                                renderAs="img"
                                tooltip="Previous"
                            />
                        </button>
                        {visibleMailPages.map((item, index) => (
                            item === 'ellipsis' ? (
                                <span key={`ellipsis-${index}`} className="admin-outside-pagination__ellipsis">
                                    …
                                </span>
                            ) : (
                                <button
                                    key={item}
                                    type="button"
                                    className={`admin-outside-pagination__page${mailPage === item ? ' is-active' : ''}`}
                                    disabled={emailsLoading}
                                    onClick={() => setMailPage(item)}
                                    aria-label={`Page ${item}`}
                                    aria-current={mailPage === item ? 'page' : undefined}
                                >
                                    {item}
                                </button>
                            )
                        ))}
                        <button
                            type="button"
                            className="admin-outside-pagination__arrow"
                            disabled={mailPage >= mailTotalPages || mailTotal === 0 || emailsLoading}
                            onClick={() => setMailPage((page) => Math.min(mailTotalPages, page + 1))}
                            aria-label="Next page"
                        >
                            <InteractiveIcon
                                defaultIcon={chevronRightIconBig}
                                hoverIcon={chevronRightIconBigHover}
                                activeIcon=""
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image"
                                renderAs="img"
                                tooltip="Next"
                            />
                        </button>
                    </div>
                    <div className="admin-outside-pagination__goto">
                        <input
                            type="number"
                            className="admin-outside-pagination__goto-input"
                            placeholder={String(mailPage)}
                            min={1}
                            max={mailTotalPages}
                            value={goToPage}
                            onChange={(e) => setGoToPage(e.target.value.replace(/\D/g, ''))}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleGoToPage();
                                }
                            }}
                            aria-label={`Go to page (1-${mailTotalPages})`}
                        />
                        <button
                            type="button"
                            className="admin-outside-pagination__goto-btn"
                            onClick={handleGoToPage}
                            disabled={!canGoToPage}
                            aria-label="Go to page"
                        >
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect width="20" height="20" fill="white"/>
                            <path d="M6 10H14M11 7L14 10L11 13" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" stroke="#717D84"/>
                            </svg>

                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AdminOutsideMail;