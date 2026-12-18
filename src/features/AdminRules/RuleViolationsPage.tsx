// import RecipientsTooltip from '@components/layout/RecipientsTooltip';
// import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
// import InteractiveIcon from '@components/ui/InteractiveIcon';
// import { showError } from '@components/ui/toast/toastNotification';
// import { useFlatpickrMonthDropdown } from '@components/ui/useFlatpickrMonthDropdown';
// import { ExpandedPanel } from '@features/AdminOutsideMail/AdminOutsideMail';
// import type { OutsideMailParty, OutsideMailPreview } from '@features/AdminOutsideMail/OutsideMailDialog';
// import chevronDownIcon from '@images/chevron-down-icon.svg';
// import chevronDownIconHover from '@images/chevron-down-icon-hover.svg';
// import chevronUpIcon from '@images/chevron-up-icon.svg';
// import closeIcon from '@images/close-icon.svg';
// import closeIconHover from '@images/close-icon-hover.svg';
// import dateIcon from '@images/date-icon-16.svg';
// import functionIcon from '@images/function-icon.svg';
// import functionIconHover from '@images/function-icon-hover.svg';
// import searchIcon from '@images/search-icon.svg';
// import {
//     adminDownloadRuleAttachment,
//     adminGetRuleViolation,
//     adminGetRuleViolationGroups,
//     adminGetRuleViolations,
//     type ViolationFilters,
//     type ViolationType,
// } from '@services/adminService/adminRuleService';
// import { downloadBlobFile } from '@services/contact/contactService';
// import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
// import { useSearchParams } from 'react-router-dom';
// import { RuleIntentOnlyCell, RuleMembersCell, RuleNameCell, RuleTextCell } from './RuleCells';
// import RulePagination from './RulePagination';
// import {
//     apiDayToDisplay,
//     apiErrorMessage,
//     displayDateTime,
//     isSuccess,
//     mergeViolationDetail,
//     parseApiDay,
//     prettyDomainLabel,
//     readViolationGroups,
//     readViolationPage,
//     toApiDay,
//     type RuleViolation,
//     type ViolationGroup,
//     type ViolationParty,
// } from './ruleModel';
// import '@styles/admin-rules.css';

// const Flatpickr = lazy(() => import('react-flatpickr'));

// const PAGE_SIZE_OPTIONS: SingleOption[] = [
//     { label: '10', value: '10' },
//     { label: '25', value: '25' },
//     { label: '50', value: '50' },
// ];
// const PAGE_SIZES = PAGE_SIZE_OPTIONS.map((option) => Number(option.value));
// const DEFAULT_LIMIT = 10;
// /** Emails per group, for the first page and every "Load more". */
// const EMAIL_LIMIT = 10;
// const SEARCH_DELAY_MS = 300;
// const EMAIL_COLUMNS = 6;

// const TABS: Array<{ value: ViolationType; label: string }> = [
//     { value: 'all', label: 'All' },
//     { value: 'sent', label: 'Sent' },
//     { value: 'received', label: 'Received' },
// ];

// const splitList = (value: string | null): string[] =>
//     (value ?? '').split(',').map((item) => item.trim()).filter(Boolean);

// const splitDraft = (value: string): string[] => {
//     const seen = new Set<string>();
//     return value
//         .split(/[\s,;]+/)
//         .map((item) => item.trim())
//         .filter((item) => {
//             const key = item.toLowerCase();
//             if (!item || seen.has(key)) return false;
//             seen.add(key);
//             return true;
//         });
// };

// const readType = (value: string | null): ViolationType =>
//     value === 'sent' || value === 'received' ? value : 'all';

// const readPositiveInt = (value: string | null, fallback: number): number => {
//     const num = Number(value);
//     return Number.isInteger(num) && num > 0 ? num : fallback;
// };

// const validDay = (value: string | null): string => (value && parseApiDay(value) ? value : '');

// type ChipGroup = { key: string; label: string; chips: Array<{ key: string; label: string; onRemove: () => void }> };

// const toOutsideParty = (party: ViolationParty): OutsideMailParty => ({ name: party.name, email: party.email });

// /** Shape the violation for the Outside mail expanded panel. */
// const toPreview = (email: RuleViolation): OutsideMailPreview => {
//     const fromList = email.fromList.length ? email.fromList : email.fromParty ? [email.fromParty] : [];
//     const toList = email.toList.length ? email.toList : email.recipients;
//     const notStored = !email.isStored;
//     return {
//         id: email.id,
//         type: email.direction,
//         direction: email.direction,
//         from: '',
//         to: '',
//         cc: '',
//         bcc: '',
//         fromList: fromList.map(toOutsideParty),
//         toList: toList.map(toOutsideParty),
//         ccList: email.ccList.map(toOutsideParty),
//         bccList: email.bccList.map(toOutsideParty),
//         subject: email.subject,
//         outsideDomain: '',
//         outsideDomains: [],
//         outsideAddresses: [],
//         date: email.date || null,
//         sentByUser: email.direction === 'sent',
//         body: notStored ? '' : email.body,
//         bodyText: email.bodyText || email.snippet,
//         hasBody: !!(email.body || email.bodyText || email.snippet),
//         messageId: '',
//         attachments: notStored ? [] : email.attachments.map((attachment) => ({
//             id: attachment.id,
//             filename: attachment.filename,
//             contentType: attachment.contentType,
//             size: attachment.size,
//             cid: null,
//             contentDisposition: null,
//             downloadUrl: attachment.downloadUrl,
//         })),
//         user: null,
//         reason: email.reason,
//     };
// };

// /** Same cell as the External emails table: avatar, name, email, optional badge and "+N". */
// const PartyCell = ({
//     name,
//     address,
//     badge,
//     email,
//     showMore,
// }: {
//     name: string;
//     address: string;
//     badge?: 'sent' | 'received';
//     email: RuleViolation;
//     showMore?: boolean;
// }) => {
//     const displayName = name || address.split('@')[0] || address || '–';
//     const initial = (displayName || address || '?').charAt(0).toUpperCase();
//     return (
//         <div className="admin-outside-party">
//             <span className="mail-profile-label admin-outside-party__avatar">{initial}</span>
//             <span className="admin-outside-party__text">
//                 <span className="admin-outside-party__name-row">
//                     <span className="admin-outside-party__name" title={displayName}>{displayName}</span>
//                     {badge === 'sent' && <span className="admin-outside-badge admin-outside-badge--sent">Sent</span>}
//                     {badge === 'received' && (
//                         <span className="admin-outside-badge admin-outside-badge--received">Received</span>
//                     )}
//                 </span>
//                 <span className="admin-outside-party__email-row">
//                     <span className="admin-outside-party__email" title={address}>{address || '–'}</span>
//                     {showMore && <MoreRecipients email={email} recipients={email.recipients} />}
//                 </span>
//             </span>
//         </div>
//     );
// };

// /** Sender cell: the member when they sent it, otherwise the outside sender. */
// const FromCell = ({ email }: { email: RuleViolation }) => {
//     const member = email.member;
//     if (member && member.role === 'sender') {
//         return <PartyCell name={member.name} address={member.email} badge="sent" email={email} />;
//     }
//     const party = email.fromParty;
//     return <PartyCell name={party?.name || ''} address={party?.email || ''} email={email} />;
// };

// /** Recipient cell: the member when they received it, otherwise the first recipient, plus "+N". */
// const ToCell = ({ email }: { email: RuleViolation }) => {
//     const member = email.member;
//     if (member && member.role === 'recipient') {
//         return <PartyCell name={member.name} address={member.email} badge="received" email={email} showMore />;
//     }
//     const party = email.recipient ?? email.recipients[0] ?? null;
//     return <PartyCell name={party?.name || ''} address={party?.email || ''} email={email} showMore />;
// };

// const MoreRecipients = ({ email, recipients }: { email: RuleViolation; recipients: ViolationParty[] }) => {
//     if (email.moreRecipients <= 0) return null;
//     return (
//         <RecipientsTooltip
//             trigger={`+${email.moreRecipients}`}
//             variant="dark"
//             className="admin-outside-party__extra"
//             tooltipClassName="external-mail-tip"
//         >
//             <span className="detail-tip-recipients-label">{`Recipients (${recipients.length})`}</span>
//             <ul className="detail-tip-admin-outside-list">
//                 {recipients.map((party, index) => (
//                     <li key={`${party.email}-${index}`} className="detail-tip-admin-outside-item">
//                         {party.name && <span className="detail-tip-admin-outside-name">{party.name}</span>}
//                         <span className="detail-tip-admin-outside-email">{party.email || party.name}</span>
//                     </li>
//                 ))}
//             </ul>
//         </RecipientsTooltip>
//     );
// };

// interface GroupState extends ViolationGroup {
//     loadingMore: boolean;
// }

// const RuleViolationsPage = () => {
//     const [searchParams, setSearchParams] = useSearchParams();

//     // URL is the source of truth for tab, filters and paging.
//     const type = readType(searchParams.get('type'));
//     const query = (searchParams.get('search') ?? '').trim();
//     const domains = splitList(searchParams.get('domain'));
//     const fromValues = splitList(searchParams.get('from'));
//     const toValues = splitList(searchParams.get('to'));
//     const ruleIds = splitList(searchParams.get('ruleIds'));
//     const startDate = validDay(searchParams.get('startDate'));
//     const endDate = validDay(searchParams.get('endDate'));
//     const page = readPositiveInt(searchParams.get('page'), 1);
//     const limitParam = readPositiveInt(searchParams.get('limit'), DEFAULT_LIMIT);
//     const limit = PAGE_SIZES.includes(limitParam) ? limitParam : DEFAULT_LIMIT;

//     const domainsKey = domains.join(',');
//     const fromKey = fromValues.join(',');
//     const toKey = toValues.join(',');
//     const ruleIdsKey = ruleIds.join(',');

//     const filters: ViolationFilters = useMemo(() => ({
//         type,
//         search: query || undefined,
//         domains,
//         from: fromValues,
//         to: toValues,
//         startDate: startDate || undefined,
//         endDate: endDate || undefined,
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }), [type, query, domainsKey, fromKey, toKey, startDate, endDate]);

//     /** Write params; '' or undefined removes them. Resets to page 1 unless page is given. */
//     const updateParams = useCallback((changes: Record<string, string | number | undefined>) => {
//         setSearchParams((current) => {
//             const next = new URLSearchParams(current);
//             if (!('page' in changes)) next.delete('page');
//             Object.entries(changes).forEach(([key, value]) => {
//                 if (value === undefined || value === '' || (key === 'page' && value === 1)) next.delete(key);
//                 else next.set(key, String(value));
//             });
//             return next;
//         }, { replace: true });
//     }, [setSearchParams]);

//     const [groups, setGroups] = useState<GroupState[]>([]);
//     const [total, setTotal] = useState(0);
//     const [totalPages, setTotalPages] = useState(1);
//     const [totalViolations, setTotalViolations] = useState(0);
//     const [loading, setLoading] = useState(true);
//     const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
//     const [expandedId, setExpandedId] = useState<string | null>(null);
//     const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
//     const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
//     const ruleNamesRef = useRef(new Map<string, string>());

//     // Search box: local text, debounced into the URL.
//     const [searchText, setSearchText] = useState(query);
//     useEffect(() => {
//         const handle = setTimeout(() => {
//             const next = searchText.trim();
//             if (next !== query) updateParams({ search: next });
//         }, SEARCH_DELAY_MS);
//         return () => clearTimeout(handle);
//     }, [searchText, query, updateParams]);

//     // Filter panel
//     const [isFilterOpen, setIsFilterOpen] = useState(false);
//     const [domainDraft, setDomainDraft] = useState('');
//     const [fromDraft, setFromDraft] = useState('');
//     const [toDraft, setToDraft] = useState('');
//     const [dateDraft, setDateDraft] = useState<Date[]>([]);
//     const [filterError, setFilterError] = useState('');
//     const filterRef = useRef<HTMLDivElement | null>(null);
//     const mountMonthDropdown = useFlatpickrMonthDropdown(0);
//     const mountMonthDropdownRef = useRef(mountMonthDropdown);
//     mountMonthDropdownRef.current = mountMonthDropdown;

//     const dateOptions = useMemo(() => ({
//         mode: 'range' as const,
//         dateFormat: 'd-m-Y',
//         allowInput: true,
//         closeOnSelect: false,
//         onReady: (_dates: Date[], _str: string, instance: any) => {
//             mountMonthDropdownRef.current(instance);
//         },
//     }), []);

//     useEffect(() => {
//         if (!isFilterOpen) return;
//         const onPointerDown = (event: MouseEvent) => {
//             const target = event.target as Element | null;
//             if (!target || target.closest('.flatpickr-calendar')) return;
//             if (!filterRef.current?.contains(target)) setIsFilterOpen(false);
//         };
//         document.addEventListener('mousedown', onPointerDown);
//         return () => document.removeEventListener('mousedown', onPointerDown);
//     }, [isFilterOpen]);

//     const openFilter = () => {
//         if (isFilterOpen) {
//             setIsFilterOpen(false);
//             return;
//         }
//         setDomainDraft(domains.join(', '));
//         setFromDraft(fromValues.join(', '));
//         setToDraft(toValues.join(', '));
//         const start = parseApiDay(startDate);
//         const end = parseApiDay(endDate);
//         setDateDraft(start && end && startDate !== endDate ? [start, end] : start ? [start] : []);
//         setFilterError('');
//         setIsFilterOpen(true);
//     };

//     const applyFilters = () => {
//         const dates = dateDraft.filter((d) => d instanceof Date && !Number.isNaN(d.getTime()));
//         const nextStart = dates[0] ? toApiDay(dates[0]) : '';
//         const nextEnd = dates[1] ? toApiDay(dates[1]) : nextStart;
//         if (nextStart && nextEnd && nextStart > nextEnd) {
//             setFilterError('Start date cannot be after end date.');
//             return;
//         }
//         updateParams({
//             domain: splitDraft(domainDraft).map((d) => d.toLowerCase().replace(/^@/, '')).join(','),
//             from: splitDraft(fromDraft).join(','),
//             to: splitDraft(toDraft).join(','),
//             startDate: nextStart,
//             endDate: nextEnd,
//         });
//         setIsFilterOpen(false);
//     };

//     const clearAll = () => {
//         setSearchText('');
//         setDomainDraft('');
//         setFromDraft('');
//         setToDraft('');
//         setDateDraft([]);
//         setFilterError('');
//         setIsFilterOpen(false);
//         updateParams({ search: '', domain: '', from: '', to: '', startDate: '', endDate: '', ruleIds: '' });
//     };

//     const hasFilters = domains.length > 0 || fromValues.length > 0 || toValues.length > 0
//         || !!startDate || ruleIds.length > 0;

//     const chipGroups: ChipGroup[] = [];
//     const listChips = (key: string, label: string, values: string[], display: (v: string) => string = (v) => v) => {
//         if (!values.length) return;
//         chipGroups.push({
//             key,
//             label,
//             chips: values.map((value) => ({
//                 key: value,
//                 label: display(value),
//                 onRemove: () => updateParams({ [key]: values.filter((v) => v !== value).join(',') }),
//             })),
//         });
//     };
//     listChips('ruleIds', 'Rule', ruleIds, (id) => ruleNamesRef.current.get(id) || 'Selected rule');
//     listChips('domain', 'Domain', domains, prettyDomainLabel);
//     listChips('to', 'To', toValues);
//     listChips('from', 'From', fromValues);
//     if (startDate) {
//         chipGroups.push({
//             key: 'date',
//             label: 'Date',
//             chips: [{
//                 key: 'date',
//                 label: endDate && endDate !== startDate
//                     ? `${apiDayToDisplay(startDate)} to ${apiDayToDisplay(endDate)}`
//                     : apiDayToDisplay(startDate),
//                 onRemove: () => updateParams({ startDate: '', endDate: '' }),
//             }],
//         });
//     }

//     // Load the groups
//     useEffect(() => {
//         let cancelled = false;
//         const load = async () => {
//             setLoading(true);
//             setExpandedId(null);
//             const response = await adminGetRuleViolationGroups({
//                 ...filters,
//                 page,
//                 limit,
//                 emailLimit: EMAIL_LIMIT,
//                 ruleIds,
//             });
//             if (cancelled) return;
//             if (!isSuccess(response)) {
//                 showError(apiErrorMessage(response, 'Rule violations could not be loaded.'));
//                 setGroups([]);
//                 setTotal(0);
//                 setTotalPages(1);
//                 setTotalViolations(0);
//                 setLoading(false);
//                 return;
//             }
//             const result = readViolationGroups(response);
//             result.groups.forEach((group) => ruleNamesRef.current.set(group.rule.id, group.rule.name));
//             setGroups(result.groups.map((group) => ({ ...group, loadingMore: false })));
//             setTotal(result.total);
//             setTotalPages(result.totalPages);
//             setTotalViolations(result.totalViolations);
//             setLoading(false);
//             if (page > result.totalPages && result.total > 0) updateParams({ page: result.totalPages });
//         };
//         load();
//         return () => {
//             cancelled = true;
//         };
//         // ruleIdsKey stands in for ruleIds.
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [filters, ruleIdsKey, page, limit]);

//     const patchGroup = (ruleId: string, patch: (group: GroupState) => GroupState) =>
//         setGroups((current) => current.map((group) => (group.rule.id === ruleId ? patch(group) : group)));

//     const loadMore = async (group: GroupState) => {
//         if (group.loadingMore) return;
//         const nextPage = group.page + 1;
//         patchGroup(group.rule.id, (g) => ({ ...g, loadingMore: true }));
//         const response = await adminGetRuleViolations(group.rule.id, { ...filters, page: nextPage, limit: EMAIL_LIMIT });
//         if (!isSuccess(response)) {
//             showError(apiErrorMessage(response, 'More emails could not be loaded.'));
//             patchGroup(group.rule.id, (g) => ({ ...g, loadingMore: false }));
//             return;
//         }
//         const result = readViolationPage(response);
//         patchGroup(group.rule.id, (g) => {
//             const seen = new Set(g.emails.map((email) => email.id));
//             return {
//                 ...g,
//                 emails: [...g.emails, ...result.emails.filter((email) => !seen.has(email.id))],
//                 page: result.page,
//                 total: result.total,
//                 totalPages: result.totalPages,
//                 loadingMore: false,
//             };
//         });
//     };

//     const loadDetail = async (ruleId: string, email: RuleViolation) => {
//         if (email.detailLoaded) return;
//         setDetailLoadingId(email.id);
//         setDetailErrors((current) => {
//             const next = { ...current };
//             delete next[email.id];
//             return next;
//         });
//         const response = await adminGetRuleViolation(ruleId, email.id, type);
//         setDetailLoadingId((current) => (current === email.id ? null : current));
//         const raw = response?.data?.email;
//         if (!isSuccess(response) || !raw || typeof raw !== 'object') {
//             setDetailErrors((current) => ({
//                 ...current,
//                 [email.id]: apiErrorMessage(response, 'The email could not be loaded.'),
//             }));
//             return;
//         }
//         patchGroup(ruleId, (group) => ({
//             ...group,
//             emails: group.emails.map((row) => (row.id === email.id ? mergeViolationDetail(row, raw) : row)),
//         }));
//     };

//     const toggleEmail = (ruleId: string, email: RuleViolation) => {
//         if (expandedId === email.id) {
//             setExpandedId(null);
//             return;
//         }
//         setExpandedId(email.id);
//         void loadDetail(ruleId, email);
//     };

//     const toggleGroup = (ruleId: string) => setCollapsed((current) => {
//         const next = new Set(current);
//         if (next.has(ruleId)) next.delete(ruleId);
//         else next.add(ruleId);
//         return next;
//     });

//     const downloadAttachment = async (email: RuleViolation, attachmentId: string) => {
//         const attachment = email.attachments.find((item) => item.id === attachmentId);
//         if (!attachment?.downloadUrl) {
//             showError('This attachment cannot be downloaded.');
//             return;
//         }
//         const result = await adminDownloadRuleAttachment(attachment.downloadUrl);
//         if (!result.success || !result.blob) {
//             showError(result.message || 'Attachment download failed.');
//             return;
//         }
//         downloadBlobFile(result.blob, attachment.filename || 'attachment');
//     };

//     const renderEmailRow = (group: GroupState, email: RuleViolation) => {
//         const isExpanded = expandedId === email.id;
//         return (
//             <Fragment key={email.id}>
//                 <tr
//                     className={isExpanded ? 'is-expanded admin-outside-table__open-summary' : undefined}
//                     {...(isExpanded ? { 'data-outside-open-id': email.id } : {})}
//                 >
//                     <td className="admin-outside-table__no">{email.no}</td>
//                     <td className="admin-outside-table__party"><FromCell email={email} /></td>
//                     <td className="admin-outside-table__party"><ToCell email={email} /></td>
//                     <td className="subject">{email.subject || '—'}</td>
//                     <td className="date">{displayDateTime(email.date)}</td>
//                     <td className="view">
//                         <button
//                             type="button"
//                             className="btn hover-link icon-hover-effect admin-outside-view-btn"
//                             aria-label={isExpanded ? 'Collapse email' : 'Expand email'}
//                             aria-expanded={isExpanded}
//                             onClick={() => toggleEmail(group.rule.id, email)}
//                         >
//                             {/* Same as External emails: the chevron turns up via CSS on the open row. */}
//                             <InteractiveIcon
//                                 defaultIcon={chevronDownIcon}
//                                 hoverIcon={chevronDownIconHover}
//                                 activeIcon=""
//                                 isActive={false}
//                                 alt=""
//                                 className="interactive-icon hover-image"
//                                 renderAs="img"
//                             />
//                         </button>
//                     </td>
//                 </tr>
//                 {isExpanded && (
//                     <tr className="admin-outside-table__open-detail">
//                         <td colSpan={EMAIL_COLUMNS}>
//                             <div className="admin-outside-open">
//                                 {!email.isStored && email.detailLoaded && (
//                                     <p className="admin-rule-violation-note">
//                                         The original email is no longer stored. Only an excerpt is available.
//                                     </p>
//                                 )}
//                                 <ExpandedPanel
//                                     email={toPreview(email)}
//                                     loading={detailLoadingId === email.id}
//                                     error={detailErrors[email.id] || ''}
//                                     onDownload={(attachment) => downloadAttachment(email, attachment.id)}
//                                 />
//                             </div>
//                         </td>
//                     </tr>
//                 )}
//             </Fragment>
//         );
//     };

//     const renderGroup = (group: GroupState) => {
//         const { rule } = group;
//         const isCollapsed = collapsed.has(rule.id);
//         return (
//             <section key={rule.id} className={`admin-rule-violation-group${isCollapsed ? ' is-collapsed' : ''}`}>
//                 {/* Rule header: same header pills as the External emails table. */}
//                 <table className="admin-outside-table admin-outside-table--external admin-rule-violation-head">
//                     <colgroup>
//                         <col className="admin-outside-col-no" />
//                         <col className="admin-rule-violation-head__col-name" />
//                         <col className="admin-rule-violation-head__col-rule" />
//                         <col className="admin-rule-violation-head__col-intent" />
//                         <col className="admin-rule-violation-head__col-members" />
//                         <col className="admin-rule-violation-head__col-note" />
//                     </colgroup>
//                     <thead>
//                         <tr>
//                             <th><span className="admin-outside-table__head-label"> </span></th>
//                             <th><span className="admin-outside-table__head-label">Rule name</span></th>
//                             <th><span className="admin-outside-table__head-label">Rule</span></th>
//                             <th><span className="admin-outside-table__head-label">Detected intent</span></th>
//                             <th><span className="admin-outside-table__head-label">Members</span></th>
//                             <th><span className="admin-outside-table__head-label">Note</span></th>
//                         </tr>
//                     </thead>
//                     <tbody>
//                         <tr>
//                             <td className="admin-outside-table__no">
//                                 <button
//                                     type="button"
//                                     className="admin-rule-violation-head__toggle"
//                                     onClick={() => toggleGroup(rule.id)}
//                                     aria-expanded={!isCollapsed}
//                                     aria-label={isCollapsed ? `Show emails for ${rule.name}` : `Hide emails for ${rule.name}`}
//                                 >
//                                     <img src={isCollapsed ? chevronDownIcon : chevronUpIcon} alt="" />
//                                 </button>
//                             </td>
//                             <td><RuleNameCell rule={rule} /></td>
//                             <td><RuleTextCell rule={rule} /></td>
//                             <td><RuleIntentOnlyCell rule={rule} /></td>
//                             <td><RuleMembersCell rule={rule} /></td>
//                             <td><span className="admin-rule-note admin-rule-ellipsis" title={rule.note}>{rule.note || '–'}</span></td>
//                         </tr>
//                     </tbody>
//                 </table>

//                 {!isCollapsed && (
//                     <>
//                         <table className="admin-outside-table admin-outside-table--external">
//                             <colgroup>
//                                 <col className="admin-outside-col-no" />
//                                 <col className="admin-outside-col-from" />
//                                 <col className="admin-outside-col-to" />
//                                 <col className="admin-outside-col-subject" />
//                                 <col className="admin-outside-col-date" />
//                                 <col className="admin-outside-col-view" />
//                             </colgroup>
//                             <thead>
//                                 <tr>
//                                     <th><span className="admin-outside-table__head-label">No.</span></th>
//                                     <th><span className="admin-outside-table__head-label">From <span className="table-th-text-separation-cross">/</span> Sender</span></th>
//                                     <th><span className="admin-outside-table__head-label">To <span className="table-th-text-separation-cross">/</span> Recipient(s)</span></th>
//                                     <th><span className="admin-outside-table__head-label">Subject</span></th>
//                                     <th><span className="admin-outside-table__head-label">Date</span></th>
//                                     <th><span className="admin-outside-table__head-label"> </span></th>
//                                 </tr>
//                             </thead>
//                             <tbody>
//                                 {group.emails.map((email) => renderEmailRow(group, email))}
//                             </tbody>
//                         </table>
//                         {group.page < group.totalPages && (
//                             <div className="admin-rule-violation-more">
//                                 <button
//                                     type="button"
//                                     className="btn-new"
//                                     disabled={group.loadingMore}
//                                     onClick={() => loadMore(group)}
//                                 >
//                                     {group.loadingMore
//                                         ? 'Loading…'
//                                         : `Load more (${Math.max(0, group.total - group.emails.length)} more)`}
//                                 </button>
//                             </div>
//                         )}
//                     </>
//                 )}
//             </section>
//         );
//     };

//     const renderContent = () => {
//         if (loading) {
//             return Array.from({ length: 3 }, (_, index) => (
//                 <div key={`skeleton-${index}`} className="admin-rule-violation-group is-skeleton" aria-hidden="true">
//                     <span className="admin-rule-skeleton admin-rule-violation-skeleton--head" />
//                     <span className="admin-rule-skeleton" />
//                     <span className="admin-rule-skeleton" />
//                     <span className="admin-rule-skeleton" />
//                 </div>
//             ));
//         }
//         if (groups.length === 0) {
//             const filtered = hasFilters || !!query;
//             return (
//                 <div className="admin-rule-empty admin-rule-violation-empty">
//                     <p>{filtered ? 'No violations match these filters' : 'No rule violations'}</p>
//                     {filtered && <button type="button" className="btn-new" onClick={clearAll}>Clear All</button>}
//                 </div>
//             );
//         }
//         return groups.map(renderGroup);
//     };

//     return (
//         <div className="admin-outside-mail admin-outside-mail--external admin-rules admin-rule-violations">
//             <section className="admin-outside-mail__detail admin-outside-mail__detail--full">
//                 <div className="admin-outside-mail__toolbar">
//                     <div className="admin-outside-mail__toolbar-start">
//                         <div className="admin-outside-mail__tabs" role="tablist" aria-label="Rule violations">
//                             {TABS.map(({ value, label }) => (
//                                 <button
//                                     key={value}
//                                     type="button"
//                                     role="tab"
//                                     aria-selected={type === value}
//                                     className={`admin-outside-mail__tab ${type === value ? 'active' : ''}`}
//                                     onClick={() => type !== value && updateParams({ type: value === 'all' ? '' : value })}
//                                 >
//                                     {label}
//                                 </button>
//                             ))}
//                         </div>
//                         <div className="admin-outside-mail__email-search admin-outside-mail__email-search--filter" ref={filterRef}>
//                             <img src={searchIcon} alt="" />
//                             <input
//                                 type="search"
//                                 className="form-control"
//                                 placeholder="Search"
//                                 value={searchText}
//                                 onChange={(event) => setSearchText(event.target.value)}
//                             />
//                             <button
//                                 type="button"
//                                 className={`btn btnic btn-grey dropdown-toggle t-filter-btn hover-link admin-rule-user-filter-btn${isFilterOpen || hasFilters ? ' active' : ''}`}
//                                 onClick={openFilter}
//                                 aria-expanded={isFilterOpen}
//                                 aria-label="Show filters"
//                             >
//                                 <InteractiveIcon
//                                     defaultIcon={functionIcon}
//                                     hoverIcon={functionIconHover}
//                                     activeIcon=""
//                                     isActive={false}
//                                     alt=""
//                                     className="interactive-icon hover-image"
//                                     renderAs="img"
//                                     tooltip="Filters"
//                                 />
//                             </button>
//                             <div className={`dropdown-menu more-list admin-rule-user-filter-menu admin-rule-mail-filter-menu${isFilterOpen ? ' show' : ''}`}>
//                                 <form
//                                     onSubmit={(event) => {
//                                         event.preventDefault();
//                                         applyFilters();
//                                     }}
//                                 >
//                                     <div className="filter-body">
//                                         <div className="form-group form-row">
//                                             <label className="control-label" htmlFor="violations-domain-filter">Domain</label>
//                                             <div className="input-control">
//                                                 <input
//                                                     id="violations-domain-filter"
//                                                     type="search"
//                                                     className="form-control"
//                                                     placeholder="e.g. gmail, yahoo.com"
//                                                     value={domainDraft}
//                                                     onChange={(event) => setDomainDraft(event.target.value)}
//                                                 />
//                                             </div>
//                                         </div>
//                                         <div className="form-group form-row">
//                                             <label className="control-label" htmlFor="violations-from-filter">From</label>
//                                             <div className="input-control">
//                                                 <input
//                                                     id="violations-from-filter"
//                                                     type="search"
//                                                     className="form-control"
//                                                     placeholder="Sender email(s)"
//                                                     value={fromDraft}
//                                                     onChange={(event) => setFromDraft(event.target.value)}
//                                                 />
//                                             </div>
//                                         </div>
//                                         <div className="form-group form-row">
//                                             <label className="control-label" htmlFor="violations-to-filter">To</label>
//                                             <div className="input-control">
//                                                 <input
//                                                     id="violations-to-filter"
//                                                     type="search"
//                                                     className="form-control"
//                                                     placeholder="Recipient email(s)"
//                                                     value={toDraft}
//                                                     onChange={(event) => setToDraft(event.target.value)}
//                                                 />
//                                             </div>
//                                         </div>
//                                         <div className="form-group form-row">
//                                             <label className="control-label">Date</label>
//                                             <div className="input-icon-add">
//                                                 <img src={dateIcon} alt="" className="input-icon-1" />
//                                                 <Suspense fallback={<input className="form-control" placeholder="Loading date picker..." readOnly />}>
//                                                     <Flatpickr
//                                                         value={dateDraft}
//                                                         onChange={(dates, _dateStr, instance) => {
//                                                             setDateDraft(dates);
//                                                             if (dates.length === 2) instance.close();
//                                                         }}
//                                                         options={dateOptions}
//                                                         className="form-control DateRangePickerStaticTop"
//                                                         placeholder="Single date or range"
//                                                     />
//                                                 </Suspense>
//                                             </div>
//                                         </div>
//                                         {filterError && <p className="admin-rule-user-filter-error">{filterError}</p>}
//                                     </div>
//                                     <div className="filter-footer">
//                                         <button type="button" className="btn-new" onClick={clearAll}>Reset</button>
//                                         <button type="submit" className="btn-new btn-new-bg">Search</button>
//                                     </div>
//                                 </form>
//                             </div>
//                         </div>
//                     </div>
//                     <div className="admin-outside-mail__toolbar-end">
//                         {!loading && totalViolations > 0 && (
//                             <span className="admin-rule-violations__count">
//                                 {`${totalViolations} violation${totalViolations === 1 ? '' : 's'}`}
//                             </span>
//                         )}
//                         <div className="admin-page-size">
//                             <div className="input-control" style={{ width: '68px' }}>
//                                 <Select2Wrapper
//                                     value={String(limit)}
//                                     onChange={(value) => {
//                                         if (!value || Number(value) === limit) return;
//                                         updateParams({ limit: Number(value) === DEFAULT_LIMIT ? '' : value });
//                                     }}
//                                     options={PAGE_SIZE_OPTIONS}
//                                     placeholder="10"
//                                     isMulti={false}
//                                 />
//                             </div>
//                         </div>
//                     </div>
//                 </div>

//                 {chipGroups.length > 0 && (
//                     <div className="admin-outside-mail__chips">
//                         {chipGroups.map((group) => (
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
//                                         <span className="admin-outside-filter-chip__close hover-link icon-hover-effect" aria-hidden="true">
//                                             <InteractiveIcon
//                                                 defaultIcon={closeIcon}
//                                                 hoverIcon={closeIconHover}
//                                                 activeIcon=""
//                                                 isActive={false}
//                                                 alt=""
//                                                 className="interactive-icon hover-image"
//                                                 renderAs="img"
//                                             />
//                                         </span>
//                                     </button>
//                                 ))}
//                             </div>
//                         ))}
//                         <button type="button" className="admin-outside-filter-chip admin-outside-filter-chip--clear" onClick={clearAll}>
//                             Clear All
//                         </button>
//                     </div>
//                 )}

//                 <div className="admin-outside-mail__table-scroll admin-rule-violation-scroll">
//                     {renderContent()}
//                 </div>

//                 <RulePagination
//                     page={page}
//                     limit={limit}
//                     total={total}
//                     totalPages={totalPages}
//                     loading={loading}
//                     onPage={(next) => updateParams({ page: next })}
//                     ariaLabel="Rule violations pagination"
//                 />
//             </section>
//         </div>
//     );
// };

// export default RuleViolationsPage;




import AppLoader from '@components/layout/AppLoader';
import RecipientsTooltip from '@components/layout/RecipientsTooltip';
import { useAdmin } from '@context/AdminDataContext';
import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import SearchFadeLoader from '@components/ui/SearchFadeLoader';
import { showError } from '@components/ui/toast/toastNotification';
import { useFlatpickrMonthDropdown } from '@components/ui/useFlatpickrMonthDropdown';
import { ExpandedPanel } from '@features/AdminOutsideMail/AdminOutsideMail';
import type { OutsideMailParty, OutsideMailPreview } from '@features/AdminOutsideMail/OutsideMailDialog';
import chevronDownIcon from '@images/chevron-down-icon.svg';
import chevronDownIconHover from '@images/chevron-down-icon-hover.svg';
// import chevronUpIcon from '@images/chevron-up-icon.svg';
import closeIcon from '@images/close-icon.svg';
import closeIconHover from '@images/close-icon-hover.svg';
import dateIcon from '@images/date-icon-16.svg';
import functionIcon from '@images/function-icon.svg';
import functionIconHover from '@images/function-icon-hover.svg';
import searchIcon from '@images/search-icon.svg';
import AdminPagination from "../AdminDashboard/AdminPagination"
import {
    adminDownloadRuleAttachment,
    adminGetRuleViolation,
    adminGetRuleViolationGroups,
    adminGetRuleViolations,
    type ViolationFilters,
    type ViolationType,
} from '@services/adminService/adminRuleService';
import { downloadBlobFile } from '@services/contact/contactService';
import SimpleBar from 'simplebar-react';
import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RuleIntentOnlyCell, RuleMembersCell, RuleNameCell, RuleTextCell } from './RuleCells';
import {
    apiDayToDisplay,
    apiErrorMessage,
    displayDateTime,
    isSuccess,
    mergeViolationDetail,
    parseApiDay,
    prettyDomainLabel,
    readViolationGroups,
    readViolationPage,
    toApiDay,
    type RuleViolation,
    type ViolationGroup,
    type ViolationParty,
} from './ruleModel';

const Flatpickr = lazy(() => import('react-flatpickr'));

const PAGE_SIZE_OPTIONS: SingleOption[] = [
    { label: '10', value: '10' },
    { label: '25', value: '25' },
    { label: '50', value: '50' },
];
const PAGE_SIZES = PAGE_SIZE_OPTIONS.map((option) => Number(option.value));
const DEFAULT_LIMIT = 10;
/** Emails per group, for the first page and every "Load more". */
const EMAIL_LIMIT = 10;
const SEARCH_DELAY_MS = 300;
const EMAIL_COLUMNS = 8;

const TABS: Array<{ value: ViolationType; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'sent', label: 'Sent' },
    { value: 'received', label: 'Received' },
];

const splitList = (value: string | null): string[] =>
    (value ?? '').split(',').map((item) => item.trim()).filter(Boolean);

const splitDraft = (value: string): string[] => {
    const seen = new Set<string>();
    return value
        .split(/[\s,;]+/)
        .map((item) => item.trim())
        .filter((item) => {
            const key = item.toLowerCase();
            if (!item || seen.has(key)) return false;
            seen.add(key);
            return true;
        });
};

const readType = (value: string | null): ViolationType =>
    value === 'sent' || value === 'received' ? value : 'all';

const readPositiveInt = (value: string | null, fallback: number): number => {
    const num = Number(value);
    return Number.isInteger(num) && num > 0 ? num : fallback;
};

const validDay = (value: string | null): string => (value && parseApiDay(value) ? value : '');

type ChipGroup = { key: string; label: string; chips: Array<{ key: string; label: string; onRemove: () => void }> };

const toOutsideParty = (party: ViolationParty): OutsideMailParty => ({ name: party.name, email: party.email });

/** Shape the violation for the Outside mail expanded panel. */
const toPreview = (email: RuleViolation): OutsideMailPreview => {
    const fromList = email.fromList.length ? email.fromList : email.fromParty ? [email.fromParty] : [];
    const toList = email.toList.length ? email.toList : email.recipients;
    const notStored = !email.isStored;
    return {
        id: email.id,
        type: email.direction,
        direction: email.direction,
        from: '',
        to: '',
        cc: '',
        bcc: '',
        fromList: fromList.map(toOutsideParty),
        toList: toList.map(toOutsideParty),
        ccList: email.ccList.map(toOutsideParty),
        bccList: email.bccList.map(toOutsideParty),
        subject: email.subject,
        outsideDomain: '',
        outsideDomains: [],
        outsideAddresses: [],
        date: email.date || null,
        sentByUser: email.direction === 'sent',
        body: notStored ? '' : email.body,
        bodyText: email.bodyText || email.snippet,
        hasBody: !!(email.body || email.bodyText || email.snippet),
        messageId: '',
        attachments: notStored ? [] : email.attachments.map((attachment) => ({
            id: attachment.id,
            filename: attachment.filename,
            contentType: attachment.contentType,
            size: attachment.size,
            cid: null,
            contentDisposition: null,
            downloadUrl: attachment.downloadUrl,
        })),
        user: null,
        reason: email.reason,
    };
};

const emailDomain = (address: string | undefined | null): string =>
    (address || '').split('@')[1]?.trim().toLowerCase() || '';

/** Same cell as the External emails table: avatar, name, email, optional badge and "+N". */
const PartyCell = ({
    name,
    address,
    badge,
    email,
    showMore,
}: {
    name: string;
    address: string;
    badge?: 'sent' | 'received';
    email: RuleViolation;
    showMore?: boolean;
}) => {
    const displayName = name || address.split('@')[0] || address || '–';
    const initial = (displayName || address || '?').charAt(0).toUpperCase();
    // Outside the organization: a domain other than the member's on this row.
    const domain = emailDomain(address);
    const memberDomain = emailDomain(email.member?.email);
    const outside = !!domain && !!memberDomain && domain !== memberDomain;
    return (
        <div className="admin-party">
            <span className={`mail-profile-label admin-party-avatar${outside ? ' is-outside' : ''}`}>{initial}</span>
            <span className="admin-party-text">
                <span className="admin-party-name-row">
                    <span className="admin-party-name" title={displayName}>{displayName}</span>
                    {badge === 'sent' && <span className="admin-badge admin-badge-sent">Sent</span>}
                    {badge === 'received' && (
                        <span className="admin-badge admin-badge-received">Received</span>
                    )}
                </span>
                <span className="admin-party-email-row">
                    <span className="admin-party-email" title={address}>{address || '–'}</span>
                    {showMore && <MoreRecipients email={email} recipients={email.recipients} />}
                </span>
            </span>
        </div>
    );
};

/** Sender cell: the member when they sent it, otherwise the outside sender. */
const FromCell = ({ email }: { email: RuleViolation }) => {
    const member = email.member;
    if (member && member.role === 'sender') {
        return <PartyCell name={member.name} address={member.email} badge="sent" email={email} />;
    }
    const party = email.fromParty;
    return <PartyCell name={party?.name || ''} address={party?.email || ''} email={email} />;
};

/** Recipient cell: the member when they received it, otherwise the first recipient, plus "+N". */
const ToCell = ({ email }: { email: RuleViolation }) => {
    const member = email.member;
    if (member && member.role === 'recipient') {
        return <PartyCell name={member.name} address={member.email} badge="received" email={email} showMore />;
    }
    const party = email.recipient ?? email.recipients[0] ?? null;
    return <PartyCell name={party?.name || ''} address={party?.email || ''} email={email} showMore />;
};

const MoreRecipients = ({ email, recipients }: { email: RuleViolation; recipients: ViolationParty[] }) => {
    if (email.moreRecipients <= 0) return null;
    return (
        <RecipientsTooltip
            trigger={`+${email.moreRecipients}`}
            variant="dark"
            className="admin-party-extra"
            tooltipClassName="external-mail-tip"
        >
            <span className="detail-tip-recipients-label">{`Recipients (${recipients.length})`}</span>
            <ul className="detail-tip-admin-outside-list">
                {recipients.map((party, index) => (
                    <li key={`${party.email}-${index}`} className="detail-tip-admin-outside-item">
                        {party.name && <span className="detail-tip-admin-outside-name">{party.name}</span>}
                        <span className="detail-tip-admin-outside-email">{party.email || party.name}</span>
                    </li>
                ))}
            </ul>
        </RecipientsTooltip>
    );
};

interface GroupState extends ViolationGroup {
    loadingMore: boolean;
}

const RuleViolationsPage = () => {
    const { isOrgPanel } = useAdmin();
    const [searchParams, setSearchParams] = useSearchParams();

    // URL is the source of truth for tab, filters and paging.
    const type = readType(searchParams.get('type'));
    const query = (searchParams.get('search') ?? '').trim();
    const domains = splitList(searchParams.get('domain'));
    const fromValues = splitList(searchParams.get('from'));
    const toValues = splitList(searchParams.get('to'));
    const ruleIds = splitList(searchParams.get('ruleIds'));
    const startDate = validDay(searchParams.get('startDate'));
    const endDate = validDay(searchParams.get('endDate'));
    const page = readPositiveInt(searchParams.get('page'), 1);
    const limitParam = readPositiveInt(searchParams.get('limit'), DEFAULT_LIMIT);
    const limit = PAGE_SIZES.includes(limitParam) ? limitParam : DEFAULT_LIMIT;

    const domainsKey = domains.join(',');
    const fromKey = fromValues.join(',');
    const toKey = toValues.join(',');
    const ruleIdsKey = ruleIds.join(',');

    const filters: ViolationFilters = useMemo(() => ({
        type,
        search: query || undefined,
        domains,
        from: fromValues,
        to: toValues,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [type, query, domainsKey, fromKey, toKey, startDate, endDate]);

    /** Write params; '' or undefined removes them. Resets to page 1 unless page is given. */
    const updateParams = useCallback((changes: Record<string, string | number | undefined>) => {
        setSearchParams((current) => {
            const next = new URLSearchParams(current);
            if (!('page' in changes)) next.delete('page');
            Object.entries(changes).forEach(([key, value]) => {
                if (value === undefined || value === '' || (key === 'page' && value === 1)) next.delete(key);
                else next.set(key, String(value));
            });
            return next;
        }, { replace: true });
    }, [setSearchParams]);

    const [groups, setGroups] = useState<GroupState[]>([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    // Count is still tracked; the "N violations" label that read it is commented out.
    const [, setTotalViolations] = useState(0);
    const [loading, setLoading] = useState(true);
    const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
    const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
    const ruleNamesRef = useRef(new Map<string, string>());

    // Search box: local text, debounced into the URL.
    const [searchText, setSearchText] = useState(query);
    useEffect(() => {
        const handle = setTimeout(() => {
            const next = searchText.trim();
            if (next !== query) updateParams({ search: next });
        }, SEARCH_DELAY_MS);
        return () => clearTimeout(handle);
    }, [searchText, query, updateParams]);

    // Filter panel
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [domainDraft, setDomainDraft] = useState('');
    const [fromDraft, setFromDraft] = useState('');
    const [toDraft, setToDraft] = useState('');
    const [dateDraft, setDateDraft] = useState<Date[]>([]);
    const [filterError, setFilterError] = useState('');
    const filterRef = useRef<HTMLDivElement | null>(null);
    const mountMonthDropdown = useFlatpickrMonthDropdown(0);
    const mountMonthDropdownRef = useRef(mountMonthDropdown);
    mountMonthDropdownRef.current = mountMonthDropdown;

    const dateOptions = useMemo(() => ({
        mode: 'range' as const,
        dateFormat: 'd-m-Y',
        allowInput: true,
        closeOnSelect: false,
        onReady: (_dates: Date[], _str: string, instance: any) => {
            mountMonthDropdownRef.current(instance);
        },
    }), []);

    useEffect(() => {
        if (!isFilterOpen) return;
        const onPointerDown = (event: MouseEvent) => {
            const target = event.target as Element | null;
            if (!target || target.closest('.flatpickr-calendar')) return;
            if (!filterRef.current?.contains(target)) setIsFilterOpen(false);
        };
        document.addEventListener('mousedown', onPointerDown);
        return () => document.removeEventListener('mousedown', onPointerDown);
    }, [isFilterOpen]);

    const openFilter = () => {
        if (isFilterOpen) {
            setIsFilterOpen(false);
            return;
        }
        setDomainDraft(domains.join(', '));
        setFromDraft(fromValues.join(', '));
        setToDraft(toValues.join(', '));
        const start = parseApiDay(startDate);
        const end = parseApiDay(endDate);
        setDateDraft(start && end && startDate !== endDate ? [start, end] : start ? [start] : []);
        setFilterError('');
        setIsFilterOpen(true);
    };

    const applyFilters = () => {
        const dates = dateDraft.filter((d) => d instanceof Date && !Number.isNaN(d.getTime()));
        const nextStart = dates[0] ? toApiDay(dates[0]) : '';
        const nextEnd = dates[1] ? toApiDay(dates[1]) : nextStart;
        if (nextStart && nextEnd && nextStart > nextEnd) {
            setFilterError('Start date cannot be after end date.');
            return;
        }
        updateParams({
            domain: splitDraft(domainDraft).map((d) => d.toLowerCase().replace(/^@/, '')).join(','),
            from: splitDraft(fromDraft).join(','),
            to: splitDraft(toDraft).join(','),
            startDate: nextStart,
            endDate: nextEnd,
        });
        setIsFilterOpen(false);
    };

    const clearAll = () => {
        setSearchText('');
        setDomainDraft('');
        setFromDraft('');
        setToDraft('');
        setDateDraft([]);
        setFilterError('');
        setIsFilterOpen(false);
        updateParams({ search: '', domain: '', from: '', to: '', startDate: '', endDate: '', ruleIds: '' });
    };

    const hasFilters = domains.length > 0 || fromValues.length > 0 || toValues.length > 0
        || !!startDate || ruleIds.length > 0;

    const chipGroups: ChipGroup[] = [];
    const listChips = (key: string, label: string, values: string[], display: (v: string) => string = (v) => v) => {
        if (!values.length) return;
        chipGroups.push({
            key,
            label,
            chips: values.map((value) => ({
                key: value,
                label: display(value),
                onRemove: () => updateParams({ [key]: values.filter((v) => v !== value).join(',') }),
            })),
        });
    };
    listChips('ruleIds', 'Rule', ruleIds, (id) => ruleNamesRef.current.get(id) || 'Selected rule');
    listChips('domain', 'Domain', domains, prettyDomainLabel);
    listChips('to', 'To', toValues);
    listChips('from', 'From', fromValues);
    if (startDate) {
        chipGroups.push({
            key: 'date',
            label: 'Date',
            chips: [{
                key: 'date',
                label: endDate && endDate !== startDate
                    ? `${apiDayToDisplay(startDate)} to ${apiDayToDisplay(endDate)}`
                    : apiDayToDisplay(startDate),
                onRemove: () => updateParams({ startDate: '', endDate: '' }),
            }],
        });
    }

    // Load the groups
    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            setExpandedId(null);
            const response = await adminGetRuleViolationGroups({
                ...filters,
                page,
                limit,
                emailLimit: EMAIL_LIMIT,
                ruleIds,
            });
            if (cancelled) return;
            if (!isSuccess(response)) {
                showError(apiErrorMessage(response, 'Rule violations could not be loaded.'));
                setGroups([]);
                setTotal(0);
                setTotalPages(1);
                setTotalViolations(0);
                setLoading(false);
                return;
            }
            const result = readViolationGroups(response);
            result.groups.forEach((group) => ruleNamesRef.current.set(group.rule.id, group.rule.name));
            setGroups(result.groups.map((group) => ({ ...group, loadingMore: false })));
            setTotal(result.total);
            setTotalPages(result.totalPages);
            setTotalViolations(result.totalViolations);
            setLoading(false);
            if (page > result.totalPages && result.total > 0) {
                updateParams({ page: result.totalPages });
                return;
            }
            // Fetch every remaining email page of each group, so the whole list
            // shows without a "Load more" button.
            result.groups
                .filter((group) => group.page < group.totalPages)
                .forEach((group) => loadRemaining(group.rule.id, group.page, () => cancelled));
        };
        load();
        return () => {
            cancelled = true;
        };
        // ruleIdsKey stands in for ruleIds.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters, ruleIdsKey, page, limit]);

    const patchGroup = (ruleId: string, patch: (group: GroupState) => GroupState) =>
        setGroups((current) => current.map((group) => (group.rule.id === ruleId ? patch(group) : group)));

    /** Fetch the group's email pages after `fromPage` one by one, appending each as it lands. */
    async function loadRemaining(ruleId: string, fromPage: number, isCancelled: () => boolean) {
        patchGroup(ruleId, (g) => ({ ...g, loadingMore: true }));
        let nextPage = fromPage + 1;
        let lastPage = Infinity;
        while (nextPage <= lastPage) {
            const response = await adminGetRuleViolations(ruleId, { ...filters, page: nextPage, limit: EMAIL_LIMIT });
            if (isCancelled()) return;
            if (!isSuccess(response)) {
                showError(apiErrorMessage(response, 'More emails could not be loaded.'));
                break;
            }
            const result = readViolationPage(response);
            patchGroup(ruleId, (g) => {
                const seen = new Set(g.emails.map((email) => email.id));
                return {
                    ...g,
                    emails: [...g.emails, ...result.emails.filter((email) => !seen.has(email.id))],
                    page: result.page,
                    total: result.total,
                    totalPages: result.totalPages,
                };
            });
            if (!result.emails.length) break;
            lastPage = result.totalPages;
            nextPage = result.page + 1;
        }
        patchGroup(ruleId, (g) => ({ ...g, loadingMore: false }));
    }

    const loadDetail = async (ruleId: string, email: RuleViolation) => {
        if (email.detailLoaded) return;
        setDetailLoadingId(email.id);
        setDetailErrors((current) => {
            const next = { ...current };
            delete next[email.id];
            return next;
        });
        const response = await adminGetRuleViolation(ruleId, email.id, type);
        setDetailLoadingId((current) => (current === email.id ? null : current));
        const raw = response?.data?.email;
        if (!isSuccess(response) || !raw || typeof raw !== 'object') {
            setDetailErrors((current) => ({
                ...current,
                [email.id]: apiErrorMessage(response, 'The email could not be loaded.'),
            }));
            return;
        }
        patchGroup(ruleId, (group) => ({
            ...group,
            emails: group.emails.map((row) => (row.id === email.id ? mergeViolationDetail(row, raw) : row)),
        }));
    };

    const toggleEmail = (ruleId: string, email: RuleViolation) => {
        if (expandedId === email.id) {
            setExpandedId(null);
            return;
        }
        setExpandedId(email.id);
        void loadDetail(ruleId, email);
    };

    const toggleGroup = (ruleId: string) => setCollapsed((current) => {
        const next = new Set(current);
        if (next.has(ruleId)) next.delete(ruleId);
        else next.add(ruleId);
        return next;
    });

    const downloadAttachment = async (email: RuleViolation, attachmentId: string) => {
        const attachment = email.attachments.find((item) => item.id === attachmentId);
        if (!attachment?.downloadUrl) {
            showError('This attachment cannot be downloaded.');
            return;
        }
        const result = await adminDownloadRuleAttachment(attachment.downloadUrl);
        if (!result.success || !result.blob) {
            showError(result.message || 'Attachment download failed.');
            return;
        }
        downloadBlobFile(result.blob, attachment.filename || 'attachment');
    };

    const renderEmailRow = (group: GroupState, email: RuleViolation) => {
        const isExpanded = expandedId === email.id;
        return (
            <Fragment key={email.id}>
                <tr
                    className={isExpanded ? 'is-expanded admin-table-open-summary' : undefined}
                    {...(isExpanded ? { 'data-outside-open-id': email.id } : {})}
                >
                    <td className="admin-table-no">{email.no}</td>
                    <td className="admin-table-party"><FromCell email={email} /></td>
                    <td className="admin-table-party"><ToCell email={email} /></td>
                    <td className="subject">{email.subject || '—'}</td>
                    <td className="activity">{email.activityLabel || '—'}</td>
                    <td className="date">{displayDateTime(email.date)}</td>
                    <td className="domain">
                        {email.outsideDomainLabels.length ? (
                            <span className="admin-domain">{email.outsideDomainLabels.join(', ')}</span>
                        ) : '—'}
                    </td>
                    <td className="view">
                        <button
                            type="button"
                            className="btn hover-link icon-hover-effect admin-view-btn"
                            aria-label={isExpanded ? 'Collapse email' : 'Expand email'}
                            aria-expanded={isExpanded}
                            onClick={() => toggleEmail(group.rule.id, email)}
                        >
                            {/* Same as External emails: the chevron turns up via CSS on the open row. */}
                            <InteractiveIcon
                                defaultIcon={chevronDownIcon}
                                hoverIcon={chevronDownIconHover}
                                activeIcon=""
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image admin-icon"
                                renderAs="img"
                            />
                        </button>
                    </td>
                </tr>
                {isExpanded && (
                    <tr className="admin-table-open-detail">
                        <td colSpan={EMAIL_COLUMNS}>
                            <div className="admin-open">
                                {!email.isStored && email.detailLoaded && (
                                    <p className="admin-rule-violation-note">
                                        The original email is no longer stored. Only an excerpt is available.
                                    </p>
                                )}
                                <ExpandedPanel
                                    email={toPreview(email)}
                                    loading={detailLoadingId === email.id}
                                    error={detailErrors[email.id] || ''}
                                    onDownload={(attachment) => downloadAttachment(email, attachment.id)}
                                />
                            </div>
                        </td>
                    </tr>
                )}
            </Fragment>
        );
    };

    const renderGroup = (group: GroupState) => {
        const { rule } = group;
        const isCollapsed = collapsed.has(rule.id);
        return (
            <section key={rule.id} className={`admin-rule-violation-group${isCollapsed ? ' is-collapsed' : ''}`}>
                {/* Rule header: same header pills as the External emails table. */}
                <table className="admin-table admin-rule-violation-head">
                    <colgroup>
                        <col className="admin-col-no" />
                        <col className="admin-rule-violation-head-col-name" />
                        <col className="admin-rule-violation-head-col-rule" />
                        <col className="admin-rule-violation-head-col-intent" />
                        <col className="admin-rule-violation-head-col-members" />
                        <col className="admin-rule-violation-head-col-note" />
                    </colgroup>
                    <thead>
                        <tr>
                            <th style={{width:'26px'}}><span className="admin-table-head-label"> </span></th>
                            <th style={{width:'270px'}}><span className="admin-table-head-label">Rule name</span></th>
                            <th style={{width:'400px'}}><span className="admin-table-head-label">Rule</span></th>
                            <th style={{width:'400px'}}><span className="admin-table-head-label">Detected intent</span></th>
                            <th style={{width:'200px'}}><span className="admin-table-head-label">Members</span></th>
                            <th style={{width:'200px'}}><span className="admin-table-head-label">Note</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="admin-table-no">
                                <div className='admin-rule-violation-head-toggle-wrapper'>
                                    <button
                                        type="button"
                                        className={`admin-rule-violation-head-toggle${isCollapsed ? '' : ' is-open'}`}
                                        onClick={() => toggleGroup(rule.id)}
                                        aria-expanded={!isCollapsed}
                                        aria-label={isCollapsed ? `Show emails for ${rule.name}` : `Hide emails for ${rule.name}`}
                                    >
                                        <InteractiveIcon
                                            defaultIcon={chevronDownIcon}
                                            hoverIcon={chevronDownIconHover}
                                            activeIcon=""
                                            isActive={false}
                                            alt=""
                                            className="interactive-icon hover-image admin-icon"
                                            renderAs="img"
                                        />
                                    </button>
                                </div>
                            </td>
                            <td><RuleNameCell rule={rule} /></td>
                            <td><RuleTextCell rule={rule} /></td>
                            <td><RuleIntentOnlyCell rule={rule} /></td>
                            <td><RuleMembersCell rule={rule} /></td>
                            <td className="admin-rule-note-td"><span className="admin-rule-note admin-rule-ellipsis" title={rule.note}>{rule.note || '–'}</span></td>
                        </tr>
                    </tbody>
                </table>

                {!isCollapsed && (
                    <>
                        <table className="admin-table">
                            <colgroup>
                                <col className="admin-col-no" />
                                <col className="admin-col-from" />
                                <col className="admin-col-to" />
                                <col className="admin-col-subject" />
                                <col className="admin-col-activity" />
                                <col className="admin-col-date" />
                                <col className="admin-col-domain" />
                                <col className="admin-col-view" />
                            </colgroup>
                            <thead>
                                <tr>
                                    <th><span className="admin-table-head-label">No.</span></th>
                                    <th><span className="admin-table-head-label">From <span className="table-th-text-separation-cross">/</span> Sender</span></th>
                                    <th><span className="admin-table-head-label">To <span className="table-th-text-separation-cross">/</span> Recipient(s)</span></th>
                                    <th><span className="admin-table-head-label">Subject</span></th>
                                    <th><span className="admin-table-head-label">Activity Type</span></th>
                                    <th><span className="admin-table-head-label">Date</span></th>
                                    <th><span className="admin-table-head-label">Outside domain</span></th>
                                    <th><span className="admin-table-head-label"> </span></th>
                                </tr>
                            </thead>
                            <tbody>
                                {group.emails.map((email) => renderEmailRow(group, email))}
                            </tbody>
                        </table>
                        {group.loadingMore && (
                            <div className="d-flex align-items-center justify-content-center py-2">
                                <SearchFadeLoader className="search-fade-loader--sm" label="Loading" />
                            </div>
                        )}
                    </>
                )}
            </section>
        );
    };

    const renderContent = () => {
        if (loading) {
            // Org admin panel: full-window loader instead of skeleton cards.
            if (isOrgPanel) return <AppLoader portal />;
            return Array.from({ length: 3 }, (_, index) => (
                <div key={`skeleton-${index}`} className="admin-rule-violation-group is-skeleton" aria-hidden="true">
                    <span className="admin-rule-skeleton admin-rule-violation-skeleton-head" />
                    <span className="admin-rule-skeleton" />
                    <span className="admin-rule-skeleton" />
                    <span className="admin-rule-skeleton" />
                </div>
            ));
        }
        if (groups.length === 0) {
            const filtered = hasFilters || !!query;
            return (
                <div className="admin-rule-empty admin-rule-violation-empty">
                    <p>{filtered ? 'No violations match these filters' : 'No rule violations'}</p>
                    {filtered && <button type="button" className="btn-new" onClick={clearAll}>Clear All</button>}
                </div>
            );
        }
        return groups.map(renderGroup);
    };

    return (
        <div className="admin-page rule-violations-page">
            <section className="admin-page-panel">
                <div className="admin-toolbar">
                    <div className="admin-toolbar-start">
                        <div className="admin-tabs" role="tablist" aria-label="Rule violations">
                            {TABS.map(({ value, label }) => (
                                <button
                                    key={value}
                                    type="button"
                                    role="tab"
                                    aria-selected={type === value}
                                    className={`admin-tab ${type === value ? 'active' : ''}`}
                                    onClick={() => type !== value && updateParams({ type: value === 'all' ? '' : value })}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <div className="search-bar admin-search admin-search-filter" ref={filterRef}>
                            <img src={searchIcon} alt="" />
                            <input
                                type="search"
                                className="form-control admin-input"
                                placeholder="Search"
                                value={searchText}
                                onChange={(event) => setSearchText(event.target.value)}
                            />
                            <button
                                type="button"
                                className={`btn btnic btn-grey dropdown-toggle t-filter-btn hover-link admin-filter-btn${isFilterOpen || hasFilters ? ' active' : ''}`}
                                onClick={openFilter}
                                aria-expanded={isFilterOpen}
                                aria-label="Show filters"
                            >
                                <InteractiveIcon
                                    defaultIcon={functionIcon}
                                    hoverIcon={functionIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="interactive-icon hover-image admin-icon"
                                    renderAs="img"
                                    tooltip="Filters"
                                />
                            </button>
                            <div className={`dropdown-menu more-list admin-filter-menu${isFilterOpen ? ' show' : ''}`}>
                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        applyFilters();
                                    }}
                                >
                                    <SimpleBar className="filter-body" autoHide={false}>
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="violations-domain-filter">Domain</label>
                                            <div className="input-control">
                                                <input
                                                    id="violations-domain-filter"
                                                    type="search"
                                                    className="form-control admin-input"
                                                    placeholder="e.g. gmail, yahoo.com"
                                                    value={domainDraft}
                                                    onChange={(event) => setDomainDraft(event.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="violations-from-filter">From</label>
                                            <div className="input-control">
                                                <input
                                                    id="violations-from-filter"
                                                    type="search"
                                                    className="form-control admin-input"
                                                    placeholder="Sender email(s)"
                                                    value={fromDraft}
                                                    onChange={(event) => setFromDraft(event.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="violations-to-filter">To</label>
                                            <div className="input-control">
                                                <input
                                                    id="violations-to-filter"
                                                    type="search"
                                                    className="form-control admin-input"
                                                    placeholder="Recipient email(s)"
                                                    value={toDraft}
                                                    onChange={(event) => setToDraft(event.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group form-row">
                                            <label className="control-label">Date</label>
                                            <div className="input-icon-add">
                                                <img src={dateIcon} alt="" className="input-icon-1" />
                                                <Suspense fallback={<input className="form-control admin-input" placeholder="Loading date picker..." readOnly />}>
                                                    <Flatpickr
                                                        value={dateDraft}
                                                        onChange={(dates, _dateStr, instance) => {
                                                            setDateDraft(dates);
                                                            if (dates.length === 2) instance.close();
                                                        }}
                                                        options={dateOptions}
                                                        className="form-control DateRangePickerStaticTop"
                                                        placeholder="Single date or range"
                                                    />
                                                </Suspense>
                                            </div>
                                        </div>
                                        {filterError && <p className="admin-filter-error">{filterError}</p>}
                                    </SimpleBar>
                                    <div className="filter-footer">
                                        <button type="button" className="btn-new" onClick={clearAll}>Reset</button>
                                        <button type="submit" className="btn-new btn-new-bg">Search</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                    <div className="admin-toolbar-end">
                        <div className="admin-page-size">
                            <div className="input-control" style={{ width: '68px' }}>
                                <Select2Wrapper
                                    value={String(limit)}
                                    onChange={(value) => {
                                        if (!value || Number(value) === limit) return;
                                        updateParams({ limit: Number(value) === DEFAULT_LIMIT ? '' : value });
                                    }}
                                    options={PAGE_SIZE_OPTIONS}
                                    placeholder="10"
                                    isMulti={false}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {chipGroups.length > 0 && (
                    <div className="admin-chips">
                        {chipGroups.map((group) => (
                            <div key={group.key} className="admin-chip-group">
                                <span className="admin-chip-group-label">{group.label}:</span>
                                {group.chips.map((chip) => (
                                    <button
                                        key={chip.key}
                                        type="button"
                                        className="admin-chip"
                                        onClick={chip.onRemove}
                                        aria-label={`Remove ${group.label} filter ${chip.label}`}
                                    >
                                        <span>{chip.label}</span>
                                        <span className="admin-chip-close hover-link icon-hover-effect" aria-hidden="true">
                                            <InteractiveIcon
                                                defaultIcon={closeIcon}
                                                hoverIcon={closeIconHover}
                                                activeIcon=""
                                                isActive={false}
                                                alt=""
                                                className="interactive-icon hover-image admin-icon"
                                                renderAs="img"
                                            />
                                        </span>
                                    </button>
                                ))}
                            </div>
                        ))}
                        <button type="button" className="admin-chip admin-chip-clear" onClick={clearAll}>
                            Clear All
                        </button>
                    </div>
                )}

                <SimpleBar className="admin-table-scroll admin-rule-violation-scroll" autoHide={false}>
                   <div className="table-section-wrapper">
                     {renderContent()}
                   </div>
                </SimpleBar>

                <AdminPagination
                    page={page}
                    limit={limit}
                    total={total}
                    totalPages={totalPages}
                    loading={loading}
                    onPage={(next) => updateParams({ page: next })}
                    ariaLabel="Rule violations pagination"
                />
            </section>
        </div>
    );
};

export default RuleViolationsPage;