// import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
// import InteractiveIcon from '@components/ui/InteractiveIcon';
// import { showError, showSuccess } from '@components/ui/toast/toastNotification';
// import { useFlatpickrMonthDropdown } from '@components/ui/useFlatpickrMonthDropdown';
// import { useAdmin } from '@context/AdminDataContext';
// import { useAdminUI } from '@context/AdminUIContext';
// import RuleSearchSelect, { type RuleSearchOption } from '@features/AdminAiRuleMail/RuleSearchSelect';
// import dateIcon from '@images/date-icon-16.svg';
// import editIcon from '@images/edit-icon.svg';
// import editIconHover from '@images/edit-icon-hover.svg';
// import functionIcon from '@images/function-icon.svg';
// import functionIconHover from '@images/function-icon-hover.svg';
// import searchIcon from '@images/search-icon.svg';
// import sortAscIcon from '@images/sort-asc-icon.svg';
// import sortAscIconHover from '@images/sort-asc-icon-hover.svg';
// import sortDescIcon from '@images/sort-desc-icon.svg';
// import sortDescIconHover from '@images/sort-desc-icon-hover.svg';
// import trashIcon from '@images/trash-icon.svg';
// import trashIconHover from '@images/trash-icon-hover.svg';
// import { adminSearchAiGroupExcludeUsers } from '@services/adminService/adminService';
// import {
//     adminDeleteRule,
//     adminGetRuleFilters,
//     adminGetRules,
//     adminRedetectRuleIntent,
//     type RuleSortBy,
//     type RuleSortOrder,
// } from '@services/adminService/adminRuleService';
// import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
// import { useNavigate, useSearchParams } from 'react-router-dom';
// import { clearRuleMembersCache, RuleIntentCell, RuleMembersCell, RuleNameCell } from './RuleCells';
// import RuleFormModal from './RuleFormModal';
// import RulePagination from './RulePagination';
// import {
//     apiDayToDisplay,
//     apiErrorMessage,
//     displayDay,
//     isSuccess,
//     parseApiDay,
//     prettyDomainLabel,
//     readDetectedIntent,
//     readId,
//     readRule,
//     readRuleFilters,
//     readRuleList,
//     toApiDay,
//     type AdminRule,
//     type FilterOption,
// } from './ruleModel';
// import '@styles/admin-rules.css';

// const Flatpickr = lazy(() => import('react-flatpickr'));

// const PAGE_SIZE_OPTIONS: SingleOption[] = [
//     { label: '10', value: '10' },
//     { label: '25', value: '25' },
//     { label: '50', value: '50' },
//     { label: '100', value: '100' },
// ];
// const PAGE_SIZES = PAGE_SIZE_OPTIONS.map((option) => Number(option.value));
// const DEFAULT_LIMIT = 10;
// const SEARCH_DELAY_MS = 300;
// const COLUMN_COUNT = 8;

// const SORT_OPTIONS: Array<{ key: string; label: string; sortBy: RuleSortBy; sortOrder: RuleSortOrder }> = [
//     { key: 'createdAt:desc', label: 'Newest first', sortBy: 'createdAt', sortOrder: 'desc' },
//     { key: 'createdAt:asc', label: 'Oldest first', sortBy: 'createdAt', sortOrder: 'asc' },
//     { key: 'updatedAt:desc', label: 'Recently updated', sortBy: 'updatedAt', sortOrder: 'desc' },
//     { key: 'name:asc', label: 'Name A–Z', sortBy: 'name', sortOrder: 'asc' },
//     { key: 'name:desc', label: 'Name Z–A', sortBy: 'name', sortOrder: 'desc' },
// ];

// const splitList = (value: string | null): string[] =>
//     (value ?? '').split(',').map((item) => item.trim()).filter(Boolean);

// const readSortBy = (value: string | null): RuleSortBy | undefined =>
//     value === 'createdAt' || value === 'updatedAt' || value === 'name' ? value : undefined;

// const readSortOrder = (value: string | null): RuleSortOrder | undefined =>
//     value === 'asc' || value === 'desc' ? value : undefined;

// const readPositiveInt = (value: string | null, fallback: number): number => {
//     const num = Number(value);
//     return Number.isInteger(num) && num > 0 ? num : fallback;
// };

// type ChipGroup = { key: string; label: string; chips: Array<{ key: string; label: string; onRemove: () => void }> };

// const AdminRules = () => {
//     const { openModal } = useAdminUI();
//     const { adminBasePath } = useAdmin();
//     const navigate = useNavigate();
//     const [searchParams, setSearchParams] = useSearchParams();

//     // URL is the source of truth for filters, sort and paging.
//     const query = (searchParams.get('search') ?? '').trim();
//     const domains = splitList(searchParams.get('domain'));
//     const memberIds = splitList(searchParams.get('memberIds'));
//     const createdBy = splitList(searchParams.get('createdBy'));
//     const startDate = parseApiDay(searchParams.get('startDate') ?? '') ? searchParams.get('startDate') ?? '' : '';
//     const endDate = parseApiDay(searchParams.get('endDate') ?? '') ? searchParams.get('endDate') ?? '' : '';
//     const sortBy = readSortBy(searchParams.get('sortBy'));
//     const sortOrder = readSortOrder(searchParams.get('sortOrder'));
//     const page = readPositiveInt(searchParams.get('page'), 1);
//     const limitParam = readPositiveInt(searchParams.get('limit'), DEFAULT_LIMIT);
//     const limit = PAGE_SIZES.includes(limitParam) ? limitParam : DEFAULT_LIMIT;

//     const domainsKey = domains.join(',');
//     const memberIdsKey = memberIds.join(',');
//     const createdByKey = createdBy.join(',');

//     /** Write params; anything set to '' or undefined is removed. Resets to page 1 unless page is given. */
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

//     const [rules, setRules] = useState<AdminRule[]>([]);
//     const [total, setTotal] = useState(0);
//     const [totalPages, setTotalPages] = useState(1);
//     const [loading, setLoading] = useState(true);
//     const [listVersion, setListVersion] = useState(0);
//     const [retryingId, setRetryingId] = useState<string | null>(null);

//     const [formRuleId, setFormRuleId] = useState<string | null | undefined>(undefined);
//     // Rule violations is the sidebar's "Rule Violations" page.
//     const violationsPath = `${adminBasePath}/ai-rule-mail`;
//     const openViolations = (rule: AdminRule) => navigate(`${violationsPath}?ruleIds=${encodeURIComponent(rule.id)}`);

//     // Search box: local text, debounced into the URL.
//     const [searchText, setSearchText] = useState(query);
//     useEffect(() => {
//         const handle = setTimeout(() => {
//             const next = searchText.trim();
//             if (next !== query) updateParams({ search: next });
//         }, SEARCH_DELAY_MS);
//         return () => clearTimeout(handle);
//     }, [searchText, query, updateParams]);

//     // Filter options and labels for chips.
//     const [creatorOptions, setCreatorOptions] = useState<FilterOption[]>([]);
//     const [memberLabels, setMemberLabels] = useState<Record<string, string>>({});

//     useEffect(() => {
//         let cancelled = false;
//         adminGetRuleFilters().then((response) => {
//             if (cancelled || !isSuccess(response)) return;
//             setCreatorOptions(readRuleFilters(response).createdBy);
//         });
//         return () => {
//             cancelled = true;
//         };
//     }, [listVersion]);

//     // Filter panel
//     const [isFilterOpen, setIsFilterOpen] = useState(false);
//     const [isSortOpen, setIsSortOpen] = useState(false);
//     const [domainDraft, setDomainDraft] = useState('');
//     const [membersDraft, setMembersDraft] = useState<RuleSearchOption[]>([]);
//     const [creatorsDraft, setCreatorsDraft] = useState<RuleSearchOption[]>([]);
//     const [dateDraft, setDateDraft] = useState<Date[]>([]);
//     const [filterError, setFilterError] = useState('');
//     const [memberQuery, setMemberQuery] = useState('');
//     const [memberOptions, setMemberOptions] = useState<RuleSearchOption[]>([]);
//     const [memberOptionsLoading, setMemberOptionsLoading] = useState(false);
//     const [creatorQuery, setCreatorQuery] = useState('');
//     const filterRef = useRef<HTMLDivElement | null>(null);
//     const sortRef = useRef<HTMLDivElement | null>(null);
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
//         if (!isFilterOpen && !isSortOpen) return;
//         const onPointerDown = (event: MouseEvent) => {
//             const target = event.target as Element | null;
//             if (!target || target.closest('.flatpickr-calendar')) return;
//             if (isFilterOpen && !filterRef.current?.contains(target)) setIsFilterOpen(false);
//             if (isSortOpen && !sortRef.current?.contains(target)) setIsSortOpen(false);
//         };
//         document.addEventListener('mousedown', onPointerDown);
//         return () => document.removeEventListener('mousedown', onPointerDown);
//     }, [isFilterOpen, isSortOpen]);

//     useEffect(() => {
//         if (!isFilterOpen) return;
//         let cancelled = false;
//         const handle = setTimeout(async () => {
//             setMemberOptionsLoading(true);
//             const response = await adminSearchAiGroupExcludeUsers({ search: memberQuery.trim() || undefined, limit: 20 });
//             if (cancelled) return;
//             const users = isSuccess(response) && Array.isArray(response?.data?.users) ? response.data.users : [];
//             setMemberOptions(users
//                 .map((raw: any): RuleSearchOption | null => {
//                     const id = readId(raw);
//                     if (!id) return null;
//                     const email = typeof raw?.email === 'string' ? raw.email : '';
//                     const name = typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : email || 'User';
//                     return { id, label: name, detail: email || undefined };
//                 })
//                 .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option));
//             setMemberOptionsLoading(false);
//         }, SEARCH_DELAY_MS);
//         return () => {
//             cancelled = true;
//             clearTimeout(handle);
//         };
//     }, [memberQuery, isFilterOpen]);

//     const creatorLabel = (id: string) => creatorOptions.find((option) => option.id === id)?.label || id;
//     const memberLabel = (id: string) => memberLabels[id] || id;

//     const openFilter = () => {
//         if (isFilterOpen) {
//             setIsFilterOpen(false);
//             return;
//         }
//         setDomainDraft(domains.join(', '));
//         setMembersDraft(memberIds.map((id) => ({ id, label: memberLabel(id) })));
//         setCreatorsDraft(createdBy.map((id) => ({ id, label: creatorLabel(id) })));
//         const start = parseApiDay(startDate);
//         const end = parseApiDay(endDate);
//         setDateDraft(start && end && startDate !== endDate ? [start, end] : start ? [start] : []);
//         setFilterError('');
//         setIsSortOpen(false);
//         setIsFilterOpen(true);
//     };

//     const applyFilters = () => {
//         const nextDomains = Array.from(new Set(
//             domainDraft.split(/[,\s]+/).map((d) => d.trim().toLowerCase().replace(/^@/, '')).filter(Boolean),
//         ));
//         const dates = dateDraft.filter((d) => d instanceof Date && !Number.isNaN(d.getTime()));
//         const nextStart = dates[0] ? toApiDay(dates[0]) : '';
//         // One date selected → same value for both, as the API expects for a single day.
//         const nextEnd = dates[1] ? toApiDay(dates[1]) : nextStart;
//         if (nextStart && nextEnd && nextStart > nextEnd) {
//             setFilterError('Start date cannot be after end date.');
//             return;
//         }
//         setMemberLabels((current) => {
//             const next = { ...current };
//             membersDraft.forEach((option) => { next[option.id] = option.label; });
//             return next;
//         });
//         updateParams({
//             domain: nextDomains.join(','),
//             memberIds: membersDraft.map((option) => option.id).join(','),
//             createdBy: creatorsDraft.map((option) => option.id).join(','),
//             startDate: nextStart,
//             endDate: nextEnd,
//         });
//         setIsFilterOpen(false);
//     };

//     const clearFilters = () => {
//         updateParams({ domain: '', memberIds: '', createdBy: '', startDate: '', endDate: '' });
//         setDomainDraft('');
//         setMembersDraft([]);
//         setCreatorsDraft([]);
//         setDateDraft([]);
//         setFilterError('');
//         setIsFilterOpen(false);
//     };

//     const clearAll = () => {
//         clearFilters();
//         setSearchText('');
//         updateParams({ search: '', domain: '', memberIds: '', createdBy: '', startDate: '', endDate: '' });
//     };

//     const hasFilters = domains.length > 0 || memberIds.length > 0 || createdBy.length > 0 || !!startDate;

//     const chipGroups: ChipGroup[] = [];
//     if (domains.length) {
//         chipGroups.push({
//             key: 'domain',
//             label: 'Domain',
//             chips: domains.map((domain) => ({
//                 key: domain,
//                 label: prettyDomainLabel(domain),
//                 onRemove: () => updateParams({ domain: domains.filter((d) => d !== domain).join(',') }),
//             })),
//         });
//     }
//     if (memberIds.length) {
//         chipGroups.push({
//             key: 'member',
//             label: 'Member',
//             chips: memberIds.map((id) => ({
//                 key: id,
//                 label: memberLabel(id),
//                 onRemove: () => updateParams({ memberIds: memberIds.filter((m) => m !== id).join(',') }),
//             })),
//         });
//     }
//     if (createdBy.length) {
//         chipGroups.push({
//             key: 'createdBy',
//             label: 'Created by',
//             chips: createdBy.map((id) => ({
//                 key: id,
//                 label: creatorLabel(id),
//                 onRemove: () => updateParams({ createdBy: createdBy.filter((c) => c !== id).join(',') }),
//             })),
//         });
//     }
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

//     // Load the list
//     useEffect(() => {
//         let cancelled = false;
//         const load = async () => {
//             setLoading(true);
//             const response = await adminGetRules({
//                 search: query || undefined,
//                 domains,
//                 memberIds,
//                 createdBy,
//                 startDate: startDate || undefined,
//                 endDate: endDate || undefined,
//                 sortBy,
//                 sortOrder,
//                 page,
//                 limit,
//             });
//             if (cancelled) return;
//             if (!isSuccess(response)) {
//                 showError(apiErrorMessage(response, 'Rules could not be loaded.'));
//                 setRules([]);
//                 setTotal(0);
//                 setTotalPages(1);
//                 setLoading(false);
//                 return;
//             }
//             const result = readRuleList(response);
//             setRules(result.rules);
//             setTotal(result.total);
//             setTotalPages(result.totalPages);
//             setLoading(false);
//             // Learn member names for the filter chips.
//             setMemberLabels((current) => {
//                 let changed = false;
//                 const next = { ...current };
//                 result.rules.forEach((rule) => rule.members.users.forEach((user) => {
//                     if (!next[user.id]) {
//                         next[user.id] = user.name;
//                         changed = true;
//                     }
//                 }));
//                 return changed ? next : current;
//             });
//             if (page > result.totalPages && result.total > 0) updateParams({ page: result.totalPages });
//         };
//         load();
//         return () => {
//             cancelled = true;
//         };
//         // List keys are joined strings so a new array with the same values does not refetch.
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [query, domainsKey, memberIdsKey, createdByKey, startDate, endDate, sortBy, sortOrder, page, limit, listVersion]);

//     const refresh = () => {
//         clearRuleMembersCache();
//         setListVersion((version) => version + 1);
//     };

//     const retryIntent = async (rule: AdminRule) => {
//         if (retryingId) return;
//         setRetryingId(rule.id);
//         const response = await adminRedetectRuleIntent(rule.id);
//         setRetryingId(null);
//         if (!isSuccess(response)) {
//             showError(apiErrorMessage(response, "Couldn't detect the intent."));
//             return;
//         }
//         const updated = readRule(response);
//         const detected = updated?.detectedIntent || readDetectedIntent(response);
//         setRules((current) => current.map((row) => {
//             if (row.id !== rule.id) return row;
//             if (updated) return { ...row, ...updated, no: row.no };
//             return detected ? { ...row, detectedIntent: detected, intentStatus: 'ready' } : row;
//         }));
//     };

//     const deleteRule = (rule: AdminRule) => {
//         openModal('deleteConfirmation', {
//             message: `Are you sure you want to delete ${rule.name || 'this rule'}?`,
//             onConfirm: async () => {
//                 const response = await adminDeleteRule(rule.id);
//                 if (!isSuccess(response)) {
//                     const message = apiErrorMessage(response, 'The rule could not be deleted.');
//                     showError(message);
//                     throw new Error(message);
//                 }
//                 showSuccess('Rule deleted');
//                 refresh();
//             },
//         });
//     };

//     const activeSortKey = sortBy && sortOrder ? `${sortBy}:${sortOrder}` : '';
//     const creatorSelectOptions: RuleSearchOption[] = creatorOptions.filter((option) => {
//         const term = creatorQuery.trim().toLowerCase();
//         return !term || option.label.toLowerCase().includes(term) || (option.detail ?? '').toLowerCase().includes(term);
//     });

//     const renderActor = (actor: AdminRule['createdBy'], date: string) => (
//         <span className="admin-rule-actor">
//             <span className="admin-rule-actor__name" title={actor?.email || actor?.name}>{actor?.name || '–'}</span>
//             <span className="admin-rule-actor__date">{actor ? displayDay(date) || '–' : '–'}</span>
//         </span>
//     );

//     const renderBody = () => {
//         if (loading) {
//             return Array.from({ length: Math.min(limit, 5) }, (_, index) => (
//                 <tr key={`skeleton-${index}`} className="admin-rule-skeleton-row" aria-hidden="true">
//                     {Array.from({ length: COLUMN_COUNT }, (__, cell) => (
//                         <td key={cell}><span className="admin-rule-skeleton" /></td>
//                     ))}
//                 </tr>
//             ));
//         }
//         if (rules.length === 0) {
//             const filtered = hasFilters || !!query;
//             return (
//                 <tr>
//                     <td colSpan={COLUMN_COUNT} className="admin-outside-table__status">
//                         <div className="admin-rule-empty">
//                             <p>{filtered ? 'No rules match these filters' : 'No rules yet'}</p>
//                             {filtered ? (
//                                 <button type="button" className="btn-new" onClick={clearAll}>Clear All</button>
//                             ) : (
//                                 <button type="button" className="btn-new btn-new-bg" onClick={() => setFormRuleId(null)}>+ Add</button>
//                             )}
//                         </div>
//                     </td>
//                 </tr>
//             );
//         }
//         return rules.map((rule) => (
//             <tr key={rule.id} className={`admin-rule-row${rule.isActive ? '' : ' is-inactive'}`}>
//                 <td className="admin-outside-table__no">{rule.no}</td>
//                 <td>
//                     <RuleNameCell rule={rule} onOpen={() => openViolations(rule)} />
//                 </td>
//                 <td className="admin-rule-col-rule">
//                     <RuleIntentCell
//                         rule={rule}
//                         onRetry={() => retryIntent(rule)}
//                         retrying={retryingId === rule.id}
//                     />
//                 </td>
//                 <td><RuleMembersCell rule={rule} /></td>
//                 <td>{renderActor(rule.createdBy, rule.createdAt)}</td>
//                 <td>{renderActor(rule.updatedBy, rule.updatedAt)}</td>
//                 <td>
//                     <span className="admin-rule-note" title={rule.note}>{rule.note || '–'}</span>
//                 </td>
//                 <td className="admin-rule-actions-cell">
//                     <div className="admin-rule-actions">
//                         <button type="button" className="btn hover-link icon-hover-effect" aria-label={`Edit ${rule.name}`} onClick={() => setFormRuleId(rule.id)}>
//                             <InteractiveIcon
//                                 defaultIcon={editIcon}
//                                 hoverIcon={editIconHover}
//                                 activeIcon=""
//                                 isActive={false}
//                                 alt=""
//                                 className="interactive-icon hover-image"
//                                 renderAs="img"
//                                 tooltip="Edit"
//                             />
//                         </button>
//                         <button type="button" className="btn hover-link icon-hover-effect" aria-label={`Delete ${rule.name}`} onClick={() => deleteRule(rule)}>
//                             <InteractiveIcon
//                                 defaultIcon={trashIcon}
//                                 hoverIcon={trashIconHover}
//                                 activeIcon=""
//                                 isActive={false}
//                                 alt=""
//                                 className="interactive-icon hover-image"
//                                 renderAs="img"
//                                 tooltip="Delete"
//                             />
//                         </button>
//                     </div>
//                 </td>
//             </tr>
//         ));
//     };

//     return (
//         <div className="admin-outside-mail admin-outside-mail--external admin-rules">
//             <section className="admin-outside-mail__detail admin-outside-mail__detail--full">
//                 <div className="admin-outside-mail__toolbar">
//                     <div className="admin-outside-mail__toolbar-start">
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
//                             <div className={`dropdown-menu more-list admin-rule-user-filter-menu admin-rule-mail-filter-menu admin-rules-filter-menu${isFilterOpen ? ' show' : ''}`}>
//                                 <form
//                                     onSubmit={(event) => {
//                                         event.preventDefault();
//                                         applyFilters();
//                                     }}
//                                 >
//                                     <div className="filter-body">
//                                         <div className="form-group form-row">
//                                             <label className="control-label" htmlFor="rules-domain-filter">Domain</label>
//                                             <div className="input-control">
//                                                 <input
//                                                     id="rules-domain-filter"
//                                                     type="search"
//                                                     className="form-control"
//                                                     placeholder="e.g. gmail.com, yahoo.com"
//                                                     value={domainDraft}
//                                                     onChange={(event) => setDomainDraft(event.target.value)}
//                                                 />
//                                             </div>
//                                         </div>
//                                         <div className="form-group form-row">
//                                             <label className="control-label" htmlFor="rules-member-filter">Member</label>
//                                             <div className="input-control">
//                                                 <RuleSearchSelect
//                                                     inputId="rules-member-filter"
//                                                     placeholder="Search users"
//                                                     selected={membersDraft}
//                                                     options={memberOptions}
//                                                     query={memberQuery}
//                                                     loading={memberOptionsLoading}
//                                                     emptyText="No users found"
//                                                     onQueryChange={setMemberQuery}
//                                                     onSelect={(option) => setMembersDraft((current) => [...current, option])}
//                                                     onRemove={(id) => setMembersDraft((current) => current.filter((o) => o.id !== id))}
//                                                 />
//                                             </div>
//                                         </div>
//                                         <div className="form-group form-row">
//                                             <label className="control-label" htmlFor="rules-creator-filter">Created by</label>
//                                             <div className="input-control">
//                                                 <RuleSearchSelect
//                                                     inputId="rules-creator-filter"
//                                                     placeholder="Search admins"
//                                                     selected={creatorsDraft}
//                                                     options={creatorSelectOptions}
//                                                     query={creatorQuery}
//                                                     emptyText="No admins found"
//                                                     onQueryChange={setCreatorQuery}
//                                                     onSelect={(option) => setCreatorsDraft((current) => [...current, option])}
//                                                     onRemove={(id) => setCreatorsDraft((current) => current.filter((o) => o.id !== id))}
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
//                                         <button type="button" className="btn-new" onClick={clearFilters}>Reset</button>
//                                         <button type="submit" className="btn-new btn-new-bg">Search</button>
//                                     </div>
//                                 </form>
//                             </div>
//                         </div>
//                         <div className="admin-rules-sort" ref={sortRef}>
//                             <button
//                                 type="button"
//                                 className={`btn btnic btn-grey hover-link admin-rule-user-filter-btn${isSortOpen || activeSortKey ? ' active' : ''}`}
//                                 onClick={() => {
//                                     setIsFilterOpen(false);
//                                     setIsSortOpen((open) => !open);
//                                 }}
//                                 aria-expanded={isSortOpen}
//                                 aria-label="Sort rules"
//                             >
//                                 <InteractiveIcon
//                                     defaultIcon={sortOrder === 'asc' ? sortAscIcon : sortDescIcon}
//                                     hoverIcon={sortOrder === 'asc' ? sortAscIconHover : sortDescIconHover}
//                                     activeIcon=""
//                                     isActive={false}
//                                     alt=""
//                                     className="interactive-icon hover-image"
//                                     renderAs="img"
//                                     tooltip="Sort"
//                                 />
//                             </button>
//                             {isSortOpen && (
//                                 <ul className="dropdown-menu more-list show admin-rules-sort__menu" role="menu">
//                                     {SORT_OPTIONS.map((option) => (
//                                         <li key={option.key}>
//                                             <button
//                                                 type="button"
//                                                 role="menuitemradio"
//                                                 aria-checked={activeSortKey === option.key}
//                                                 className={`dropdown-item${activeSortKey === option.key ? ' active' : ''}`}
//                                                 onClick={() => {
//                                                     updateParams({ sortBy: option.sortBy, sortOrder: option.sortOrder });
//                                                     setIsSortOpen(false);
//                                                 }}
//                                             >
//                                                 {option.label}
//                                             </button>
//                                         </li>
//                                     ))}
//                                 </ul>
//                             )}
//                         </div>
//                     </div>
//                     <div className="admin-outside-mail__toolbar-end">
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
//                         <button type="button" className="btn-new" onClick={() => navigate(violationsPath)}>
//                             Violations
//                         </button>
//                         <button type="button" className="btn-new btn-new-bg admin-rules-add" onClick={() => setFormRuleId(null)}>
//                             + Add
//                         </button>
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
//                                         <span className="admin-outside-filter-chip__close" aria-hidden="true">×</span>
//                                     </button>
//                                 ))}
//                             </div>
//                         ))}
//                         <button type="button" className="admin-outside-filter-chip admin-outside-filter-chip--clear" onClick={clearFilters}>
//                             Clear All
//                         </button>
//                     </div>
//                 )}

//                 <div className="admin-outside-mail__table-scroll">
//                     <table className="admin-outside-table admin-outside-table--external admin-rules-table">
//                         <colgroup>
//                             <col className="admin-rules-col-no" />
//                             <col className="admin-rules-col-name" />
//                             <col className="admin-rules-col-rule" />
//                             <col className="admin-rules-col-members" />
//                             <col className="admin-rules-col-actor" />
//                             <col className="admin-rules-col-actor" />
//                             <col className="admin-rules-col-note" />
//                             <col className="admin-rules-col-actions" />
//                         </colgroup>
//                         <thead>
//                             <tr>
//                                 <th><span className="admin-outside-table__head-label">No.</span></th>
//                                 <th><span className="admin-outside-table__head-label">Rule name</span></th>
//                                 <th>
//                                     <span className="admin-outside-table__head-label">
//                                         Rule <span className="table-th-text-separation-cross">⁞</span> Detected intent
//                                     </span>
//                                 </th>
//                                 <th><span className="admin-outside-table__head-label">Members</span></th>
//                                 <th><span className="admin-outside-table__head-label">Created by</span></th>
//                                 <th><span className="admin-outside-table__head-label">Updated by</span></th>
//                                 <th><span className="admin-outside-table__head-label">Note</span></th>
//                                 <th><span className="admin-outside-table__head-label"> </span></th>
//                             </tr>
//                         </thead>
//                         <tbody>{renderBody()}</tbody>
//                     </table>
//                 </div>

//                 <RulePagination
//                     page={page}
//                     limit={limit}
//                     total={total}
//                     totalPages={totalPages}
//                     loading={loading}
//                     onPage={(next) => updateParams({ page: next })}
//                     ariaLabel="Rules pagination"
//                 />
//             </section>

//             {formRuleId !== undefined && (
//                 <RuleFormModal
//                     ruleId={formRuleId}
//                     onClose={() => setFormRuleId(undefined)}
//                     onSaved={refresh}
//                 />
//             )}
//         </div>
//     );
// };

// export default AdminRules;




import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import { showError, showSuccess } from '@components/ui/toast/toastNotification';
import { useFlatpickrMonthDropdown } from '@components/ui/useFlatpickrMonthDropdown';
import { useAdmin } from '@context/AdminDataContext';
import { useAdminUI } from '@context/AdminUIContext';
import AppLoader from '@components/layout/AppLoader';
import RuleSearchSelect, { type RuleSearchOption } from '@features/AdminAiRuleMail/RuleSearchSelect';
import dateIcon from '@images/date-icon-16.svg';
import editIcon from '@images/edit-icon.svg';
import editIconHover from '@images/edit-icon-hover.svg';
import functionIcon from '@images/function-icon.svg';
import functionIconHover from '@images/function-icon-hover.svg';
import searchIcon from '@images/search-icon.svg';
import sortAscIcon from '@images/sort-asc-icon.svg';
import sortAscIconHover from '@images/sort-asc-icon-hover.svg';
import sortDescIcon from '@images/sort-desc-icon.svg';
import sortDescIconHover from '@images/sort-desc-icon-hover.svg';
import trashIcon from '@images/trash-icon.svg';
import trashIconHover from '@images/trash-icon-hover.svg';
import { adminSearchAiGroupExcludeUsers } from '@services/adminService/adminService';
import {
    adminDeleteRule,
    adminGetRuleFilters,
    adminGetRules,
    adminRedetectRuleIntent,
    type RuleSortBy,
    type RuleSortOrder,
} from '@services/adminService/adminRuleService';
import SimpleBar from 'simplebar-react';import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { clearRuleMembersCache, RuleIntentCell, RuleMembersCell, RuleNameCell } from './RuleCells';
import RuleFormModal from './RuleFormModal';
import AdminPagination from "../AdminDashboard/AdminPagination"
import {
    apiDayToDisplay,
    apiErrorMessage,
    displayDay,
    isSuccess,
    parseApiDay,
    prettyDomainLabel,
    readDetectedIntent,
    readId,
    readRule,
    readRuleFilters,
    readRuleList,
    toApiDay,
    type AdminRule,
    type FilterOption,
} from './ruleModel';

const Flatpickr = lazy(() => import('react-flatpickr'));

const PAGE_SIZE_OPTIONS: SingleOption[] = [
    { label: '10', value: '10' },
    { label: '25', value: '25' },
    { label: '50', value: '50' },
    { label: '100', value: '100' },
];
const PAGE_SIZES = PAGE_SIZE_OPTIONS.map((option) => Number(option.value));
const DEFAULT_LIMIT = 10;
const SEARCH_DELAY_MS = 300;
const COLUMN_COUNT = 8;

const SORT_OPTIONS: Array<{ key: string; label: string; sortBy: RuleSortBy; sortOrder: RuleSortOrder }> = [
    { key: 'createdAt:desc', label: 'Newest first', sortBy: 'createdAt', sortOrder: 'desc' },
    { key: 'createdAt:asc', label: 'Oldest first', sortBy: 'createdAt', sortOrder: 'asc' },
    { key: 'updatedAt:desc', label: 'Recently updated', sortBy: 'updatedAt', sortOrder: 'desc' },
    { key: 'name:asc', label: 'Name A–Z', sortBy: 'name', sortOrder: 'asc' },
    { key: 'name:desc', label: 'Name Z–A', sortBy: 'name', sortOrder: 'desc' },
];

const splitList = (value: string | null): string[] =>
    (value ?? '').split(',').map((item) => item.trim()).filter(Boolean);

const readSortBy = (value: string | null): RuleSortBy | undefined =>
    value === 'createdAt' || value === 'updatedAt' || value === 'name' ? value : undefined;

const readSortOrder = (value: string | null): RuleSortOrder | undefined =>
    value === 'asc' || value === 'desc' ? value : undefined;

const readPositiveInt = (value: string | null, fallback: number): number => {
    const num = Number(value);
    return Number.isInteger(num) && num > 0 ? num : fallback;
};

type ChipGroup = { key: string; label: string; chips: Array<{ key: string; label: string; onRemove: () => void }> };

const AdminRules = () => {
    const { openModal } = useAdminUI();
    const { adminBasePath, isOrgPanel } = useAdmin();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    // URL is the source of truth for filters, sort and paging.
    const query = (searchParams.get('search') ?? '').trim();
    const domains = splitList(searchParams.get('domain'));
    const memberIds = splitList(searchParams.get('memberIds'));
    const createdBy = splitList(searchParams.get('createdBy'));
    const startDate = parseApiDay(searchParams.get('startDate') ?? '') ? searchParams.get('startDate') ?? '' : '';
    const endDate = parseApiDay(searchParams.get('endDate') ?? '') ? searchParams.get('endDate') ?? '' : '';
    const sortBy = readSortBy(searchParams.get('sortBy'));
    const sortOrder = readSortOrder(searchParams.get('sortOrder'));
    const page = readPositiveInt(searchParams.get('page'), 1);
    const limitParam = readPositiveInt(searchParams.get('limit'), DEFAULT_LIMIT);
    const limit = PAGE_SIZES.includes(limitParam) ? limitParam : DEFAULT_LIMIT;

    const domainsKey = domains.join(',');
    const memberIdsKey = memberIds.join(',');
    const createdByKey = createdBy.join(',');

    /** Write params; anything set to '' or undefined is removed. Resets to page 1 unless page is given. */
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

    const [rules, setRules] = useState<AdminRule[]>([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [listVersion, setListVersion] = useState(0);
    const [retryingId, setRetryingId] = useState<string | null>(null);

    const [formRuleId, setFormRuleId] = useState<string | null | undefined>(undefined);
    // Rule violations is the sidebar's "Rule Violations" page.
    const violationsPath = `${adminBasePath}/ai-rule-mail`;
    const openViolations = (rule: AdminRule) => navigate(`${violationsPath}?ruleIds=${encodeURIComponent(rule.id)}`);

    // Search box: local text, debounced into the URL.
    const [searchText, setSearchText] = useState(query);
    useEffect(() => {
        const handle = setTimeout(() => {
            const next = searchText.trim();
            if (next !== query) updateParams({ search: next });
        }, SEARCH_DELAY_MS);
        return () => clearTimeout(handle);
    }, [searchText, query, updateParams]);

    // Filter options and labels for chips.
    const [creatorOptions, setCreatorOptions] = useState<FilterOption[]>([]);
    const [memberLabels, setMemberLabels] = useState<Record<string, string>>({});

    useEffect(() => {
        let cancelled = false;
        adminGetRuleFilters().then((response) => {
            if (cancelled || !isSuccess(response)) return;
            setCreatorOptions(readRuleFilters(response).createdBy);
        });
        return () => {
            cancelled = true;
        };
    }, [listVersion]);

    // Filter panel
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [isSortOpen, setIsSortOpen] = useState(false);
    const [domainDraft, setDomainDraft] = useState('');
    const [membersDraft, setMembersDraft] = useState<RuleSearchOption[]>([]);
    const [creatorsDraft, setCreatorsDraft] = useState<RuleSearchOption[]>([]);
    const [dateDraft, setDateDraft] = useState<Date[]>([]);
    const [filterError, setFilterError] = useState('');
    const [memberQuery, setMemberQuery] = useState('');
    const [memberOptions, setMemberOptions] = useState<RuleSearchOption[]>([]);
    const [memberOptionsLoading, setMemberOptionsLoading] = useState(false);
    const [creatorQuery, setCreatorQuery] = useState('');
    const filterRef = useRef<HTMLDivElement | null>(null);
    const sortRef = useRef<HTMLDivElement | null>(null);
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
        if (!isFilterOpen && !isSortOpen) return;
        const onPointerDown = (event: MouseEvent) => {
            const target = event.target as Element | null;
            if (!target || target.closest('.flatpickr-calendar')) return;
            if (isFilterOpen && !filterRef.current?.contains(target)) setIsFilterOpen(false);
            if (isSortOpen && !sortRef.current?.contains(target)) setIsSortOpen(false);
        };
        document.addEventListener('mousedown', onPointerDown);
        return () => document.removeEventListener('mousedown', onPointerDown);
    }, [isFilterOpen, isSortOpen]);

    useEffect(() => {
        if (!isFilterOpen) return;
        let cancelled = false;
        const handle = setTimeout(async () => {
            setMemberOptionsLoading(true);
            const response = await adminSearchAiGroupExcludeUsers({ search: memberQuery.trim() || undefined, limit: 20 });
            if (cancelled) return;
            const users = isSuccess(response) && Array.isArray(response?.data?.users) ? response.data.users : [];
            setMemberOptions(users
                .map((raw: any): RuleSearchOption | null => {
                    const id = readId(raw);
                    if (!id) return null;
                    const email = typeof raw?.email === 'string' ? raw.email : '';
                    const name = typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : email || 'User';
                    return { id, label: name, detail: email || undefined };
                })
                .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option));
            setMemberOptionsLoading(false);
        }, SEARCH_DELAY_MS);
        return () => {
            cancelled = true;
            clearTimeout(handle);
        };
    }, [memberQuery, isFilterOpen]);

    const creatorLabel = (id: string) => creatorOptions.find((option) => option.id === id)?.label || id;
    const memberLabel = (id: string) => memberLabels[id] || id;

    const openFilter = () => {
        if (isFilterOpen) {
            setIsFilterOpen(false);
            return;
        }
        setDomainDraft(domains.join(', '));
        setMembersDraft(memberIds.map((id) => ({ id, label: memberLabel(id) })));
        setCreatorsDraft(createdBy.map((id) => ({ id, label: creatorLabel(id) })));
        const start = parseApiDay(startDate);
        const end = parseApiDay(endDate);
        setDateDraft(start && end && startDate !== endDate ? [start, end] : start ? [start] : []);
        setFilterError('');
        setIsSortOpen(false);
        setIsFilterOpen(true);
    };

    const applyFilters = () => {
        const nextDomains = Array.from(new Set(
            domainDraft.split(/[,\s]+/).map((d) => d.trim().toLowerCase().replace(/^@/, '')).filter(Boolean),
        ));
        const dates = dateDraft.filter((d) => d instanceof Date && !Number.isNaN(d.getTime()));
        const nextStart = dates[0] ? toApiDay(dates[0]) : '';
        // One date selected → same value for both, as the API expects for a single day.
        const nextEnd = dates[1] ? toApiDay(dates[1]) : nextStart;
        if (nextStart && nextEnd && nextStart > nextEnd) {
            setFilterError('Start date cannot be after end date.');
            return;
        }
        setMemberLabels((current) => {
            const next = { ...current };
            membersDraft.forEach((option) => { next[option.id] = option.label; });
            return next;
        });
        updateParams({
            domain: nextDomains.join(','),
            memberIds: membersDraft.map((option) => option.id).join(','),
            createdBy: creatorsDraft.map((option) => option.id).join(','),
            startDate: nextStart,
            endDate: nextEnd,
        });
        setIsFilterOpen(false);
    };

    const clearFilters = () => {
        updateParams({ domain: '', memberIds: '', createdBy: '', startDate: '', endDate: '' });
        setDomainDraft('');
        setMembersDraft([]);
        setCreatorsDraft([]);
        setDateDraft([]);
        setFilterError('');
        setIsFilterOpen(false);
    };

    const clearAll = () => {
        clearFilters();
        setSearchText('');
        updateParams({ search: '', domain: '', memberIds: '', createdBy: '', startDate: '', endDate: '' });
    };

    const hasFilters = domains.length > 0 || memberIds.length > 0 || createdBy.length > 0 || !!startDate;

    const chipGroups: ChipGroup[] = [];
    if (domains.length) {
        chipGroups.push({
            key: 'domain',
            label: 'Domain',
            chips: domains.map((domain) => ({
                key: domain,
                label: prettyDomainLabel(domain),
                onRemove: () => updateParams({ domain: domains.filter((d) => d !== domain).join(',') }),
            })),
        });
    }
    if (memberIds.length) {
        chipGroups.push({
            key: 'member',
            label: 'Member',
            chips: memberIds.map((id) => ({
                key: id,
                label: memberLabel(id),
                onRemove: () => updateParams({ memberIds: memberIds.filter((m) => m !== id).join(',') }),
            })),
        });
    }
    if (createdBy.length) {
        chipGroups.push({
            key: 'createdBy',
            label: 'Created by',
            chips: createdBy.map((id) => ({
                key: id,
                label: creatorLabel(id),
                onRemove: () => updateParams({ createdBy: createdBy.filter((c) => c !== id).join(',') }),
            })),
        });
    }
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

    // Load the list
    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            const response = await adminGetRules({
                search: query || undefined,
                domains,
                memberIds,
                createdBy,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                sortBy,
                sortOrder,
                page,
                limit,
            });
            if (cancelled) return;
            if (!isSuccess(response)) {
                showError(apiErrorMessage(response, 'Rules could not be loaded.'));
                setRules([]);
                setTotal(0);
                setTotalPages(1);
                setLoading(false);
                return;
            }
            const result = readRuleList(response);
            setRules(result.rules);
            setTotal(result.total);
            setTotalPages(result.totalPages);
            setLoading(false);
            // Learn member names for the filter chips.
            setMemberLabels((current) => {
                let changed = false;
                const next = { ...current };
                result.rules.forEach((rule) => rule.members.users.forEach((user) => {
                    if (!next[user.id]) {
                        next[user.id] = user.name;
                        changed = true;
                    }
                }));
                return changed ? next : current;
            });
            if (page > result.totalPages && result.total > 0) updateParams({ page: result.totalPages });
        };
        load();
        return () => {
            cancelled = true;
        };
        // List keys are joined strings so a new array with the same values does not refetch.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, domainsKey, memberIdsKey, createdByKey, startDate, endDate, sortBy, sortOrder, page, limit, listVersion]);

    const refresh = () => {
        clearRuleMembersCache();
        setListVersion((version) => version + 1);
    };

    const retryIntent = async (rule: AdminRule) => {
        if (retryingId) return;
        setRetryingId(rule.id);
        const response = await adminRedetectRuleIntent(rule.id);
        setRetryingId(null);
        if (!isSuccess(response)) {
            showError(apiErrorMessage(response, "Couldn't detect the intent."));
            return;
        }
        const updated = readRule(response);
        const detected = updated?.detectedIntent || readDetectedIntent(response);
        setRules((current) => current.map((row) => {
            if (row.id !== rule.id) return row;
            if (updated) return { ...row, ...updated, no: row.no };
            return detected ? { ...row, detectedIntent: detected, intentStatus: 'ready' } : row;
        }));
    };

    const deleteRule = (rule: AdminRule) => {
        openModal('deleteConfirmation', {
            message: `Are you sure you want to delete ${rule.name || 'this rule'}?`,
            onConfirm: async () => {
                const response = await adminDeleteRule(rule.id);
                if (!isSuccess(response)) {
                    const message = apiErrorMessage(response, 'The rule could not be deleted.');
                    showError(message);
                    throw new Error(message);
                }
                showSuccess('Rule deleted');
                refresh();
            },
        });
    };

    const activeSortKey = sortBy && sortOrder ? `${sortBy}:${sortOrder}` : '';
    const creatorSelectOptions: RuleSearchOption[] = creatorOptions.filter((option) => {
        const term = creatorQuery.trim().toLowerCase();
        return !term || option.label.toLowerCase().includes(term) || (option.detail ?? '').toLowerCase().includes(term);
    });

    const renderActor = (actor: AdminRule['createdBy'], date: string) => (
        <span className="admin-rule-actor">
            <span className="admin-rule-actor-name" title={actor?.email || actor?.name}>{actor?.name || '–'}</span>
            <span className="admin-rule-actor-date">{actor ? displayDay(date) || '–' : '–'}</span>
        </span>
    );

    const renderBody = () => {
        if (loading) {
            // Org admin panel: full-window loader instead of skeleton rows.
            if (isOrgPanel) return <AppLoader portal />;
            return Array.from({ length: Math.min(limit, 5) }, (_, index) => (
                <tr key={`skeleton-${index}`} className="admin-rule-skeleton-row" aria-hidden="true">
                    {Array.from({ length: COLUMN_COUNT }, (__, cell) => (
                        <td key={cell}><span className="admin-rule-skeleton" /></td>
                    ))}
                </tr>
            ));
        }
        if (rules.length === 0) {
            const filtered = hasFilters || !!query;
            return (
                <tr>
                    <td colSpan={COLUMN_COUNT} className="admin-table-status">
                        <div className="admin-rule-empty">
                            <p>{filtered ? 'No rules match these filters' : 'No rules yet'}</p>
                            {filtered ? (
                                <button type="button" className="btn-new" onClick={clearAll}>Clear All</button>
                            ) : (
                                <button type="button" className="btn-new btn-new-bg" onClick={() => setFormRuleId(null)}>+ Add</button>
                            )}
                        </div>
                    </td>
                </tr>
            );
        }
        return rules.map((rule) => (
            <tr key={rule.id} className={`admin-rule-row${rule.isActive ? '' : ' is-inactive'}`}>
                <td className="admin-table-no">{rule.no}</td>
                <td>
                    <RuleNameCell rule={rule} onOpen={() => openViolations(rule)} />
                </td>
                <td className="admin-rule-col-rule">
                    <RuleIntentCell
                        rule={rule}
                        onRetry={() => retryIntent(rule)}
                        retrying={retryingId === rule.id}
                    />
                </td>
                <td><RuleMembersCell rule={rule} /></td>
                <td>{renderActor(rule.createdBy, rule.createdAt)}</td>
                <td>{renderActor(rule.updatedBy, rule.updatedAt)}</td>
                <td className="admin-rule-note-wrapper">
                    <span className="admin-rule-note" title={rule.note}>{rule.note || '–'}</span>
                </td>
                <td className="admin-rule-actions-cell">
                    <div className="admin-rule-actions">
                        <button type="button" className="btn hover-link icon-hover-effect" aria-label={`Edit ${rule.name}`} onClick={() => setFormRuleId(rule.id)}>
                            <InteractiveIcon
                                defaultIcon={editIcon}
                                hoverIcon={editIconHover}
                                activeIcon=""
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image admin-icon"
                                renderAs="img"
                                tooltip="Edit"
                            />
                        </button>
                        <button type="button" className="btn hover-link icon-hover-effect" aria-label={`Delete ${rule.name}`} onClick={() => deleteRule(rule)}>
                            <InteractiveIcon
                                defaultIcon={trashIcon}
                                hoverIcon={trashIconHover}
                                activeIcon=""
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image admin-icon"
                                renderAs="img"
                                tooltip="Delete"
                            />
                        </button>
                    </div>
                </td>
            </tr>
        ));
    };

    return (
        <div className="admin-page rules-page">
            <section className="admin-page-panel">
                <div className="admin-toolbar">
                    <div className="admin-toolbar-start">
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
                            <div className={`dropdown-menu more-list admin-filter-menu admin-rules-filter-menu${isFilterOpen ? ' show' : ''}`}>
                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        applyFilters();
                                    }}
                                >
                                    <SimpleBar className="filter-body" autoHide={false}>
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="rules-domain-filter">Domain</label>
                                            <div className="input-control">
                                                <input
                                                    id="rules-domain-filter"
                                                    type="search"
                                                    className="form-control admin-input"
                                                    placeholder="e.g. gmail.com, yahoo.com"
                                                    value={domainDraft}
                                                    onChange={(event) => setDomainDraft(event.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="rules-member-filter">Member</label>
                                            <div className="input-control">
                                                <RuleSearchSelect
                                                    inputId="rules-member-filter"
                                                    placeholder="Search users"
                                                    selected={membersDraft}
                                                    options={memberOptions}
                                                    query={memberQuery}
                                                    loading={memberOptionsLoading}
                                                    emptyText="No users found"
                                                    onQueryChange={setMemberQuery}
                                                    onSelect={(option) => setMembersDraft((current) => [...current, option])}
                                                    onRemove={(id) => setMembersDraft((current) => current.filter((o) => o.id !== id))}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="rules-creator-filter">Created by</label>
                                            <div className="input-control">
                                                <RuleSearchSelect
                                                    inputId="rules-creator-filter"
                                                    placeholder="Search admins"
                                                    selected={creatorsDraft}
                                                    options={creatorSelectOptions}
                                                    query={creatorQuery}
                                                    emptyText="No admins found"
                                                    onQueryChange={setCreatorQuery}
                                                    onSelect={(option) => setCreatorsDraft((current) => [...current, option])}
                                                    onRemove={(id) => setCreatorsDraft((current) => current.filter((o) => o.id !== id))}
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
                                        <button type="button" className="btn-new" onClick={clearFilters}>Reset</button>
                                        <button type="submit" className="btn-new btn-new-bg">Search</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                        <div className="admin-rules-sort" ref={sortRef}>
                            <button
                                type="button"
                                className={`btn btnic btn-grey hover-link admin-filter-btn${isSortOpen || activeSortKey ? ' active' : ''}`}
                                onClick={() => {
                                    setIsFilterOpen(false);
                                    setIsSortOpen((open) => !open);
                                }}
                                aria-expanded={isSortOpen}
                                aria-label="Sort rules"
                            >
                                <InteractiveIcon
                                    defaultIcon={sortOrder === 'asc' ? sortAscIcon : sortDescIcon}
                                    hoverIcon={sortOrder === 'asc' ? sortAscIconHover : sortDescIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="interactive-icon hover-image admin-icon"
                                    renderAs="img"
                                    tooltip="Sort"
                                />
                            </button>
                            {isSortOpen && (
                                <ul className="dropdown-menu more-list show admin-rules-sort-menu" role="menu">
                                    {SORT_OPTIONS.map((option) => (
                                        <li key={option.key}>
                                            <button
                                                type="button"
                                                role="menuitemradio"
                                                aria-checked={activeSortKey === option.key}
                                                className={`dropdown-item${activeSortKey === option.key ? ' active' : ''}`}
                                                onClick={() => {
                                                    updateParams({ sortBy: option.sortBy, sortOrder: option.sortOrder });
                                                    setIsSortOpen(false);
                                                }}
                                            >
                                                {option.label}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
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
                        <button type="button" className="btn-new btn-new-bg admin-btn admin-rules-add" onClick={() => setFormRuleId(null)}>
                            Add
                        </button>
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
                                        <span className="admin-chip-close" aria-hidden="true">×</span>
                                    </button>
                                ))}
                            </div>
                        ))}
                        <button type="button" className="admin-chip admin-chip-clear" onClick={clearFilters}>
                            Clear All
                        </button>
                    </div>
                )}

                <SimpleBar className="admin-table-scroll" autoHide={false}>
                    <table className="admin-table admin-rules-table">
                        <colgroup>
                            <col className="admin-rules-col-no" />
                            <col className="admin-rules-col-name" />
                            <col className="admin-rules-col-rule" />
                            <col className="admin-rules-col-members" />
                            <col className="admin-rules-col-actor" />
                            <col className="admin-rules-col-actor" />
                            <col className="admin-rules-col-note" />
                            <col className="admin-rules-col-actions" />
                        </colgroup>
                        <thead>
                            <tr>
                                <th ><span className="admin-table-head-label">No.</span></th>
                                <th style={{ minWidth: "150px" }}><span className="admin-table-head-label">Rule name</span></th>
                                <th>
                                    <span className="admin-table-head-label">
                                        Rule <span className="table-th-text-separation-cross">|</span> Detected intent
                                    </span>
                                </th>
                                <th><span className="admin-table-head-label">Members</span></th>
                                <th><span className="admin-table-head-label">Created by</span></th>
                                <th><span className="admin-table-head-label">Updated by</span></th>
                                <th><span className="admin-table-head-label">Note</span></th>
                                <th style={{ minWidth: "70px" }}><span className="admin-table-head-label"> </span></th>
                            </tr>
                        </thead>
                        <tbody>{renderBody()}</tbody>
                    </table>
                </SimpleBar>

                <AdminPagination
                    page={page}
                    limit={limit}
                    total={total}
                    totalPages={totalPages}
                    loading={loading}
                    onPage={(next) => updateParams({ page: next })}
                    ariaLabel="Rules pagination"
                />
            </section>

            {formRuleId !== undefined && (
                <RuleFormModal
                    ruleId={formRuleId}
                    onClose={() => setFormRuleId(undefined)}
                    onSaved={refresh}
                />
            )}
        </div>
    );
};

export default AdminRules;