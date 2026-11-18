import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import { useFlatpickrMonthDropdown } from '@components/ui/useFlatpickrMonthDropdown';
import { useScreen } from '@context/ScreenContext';
import chevronLeftIconBig from '@images/chevron-left-icon-big.svg';
import chevronRightIconBig from '@images/chevron-right-icon-big.svg';
import dateIcon from '@images/date-icon-16.svg';
import functionIcon from '@images/function-icon.svg';
import functionIconHover from '@images/function-icon-hover.svg';
import searchIcon from '@images/search-icon.svg';
import viewIcon from '@images/view-icon.svg';
import viewIconHover from '@images/view-icon-hover.svg';
import {
    adminGetOutsideMail,
    adminGetOutsideMailUsers,
    type OutsideMailType,
} from '@services/adminService/adminService';
import { formatDate, TimeFormat } from '@utils/dateUtil';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import OutsideMailDialog, { type OutsideMailPreview } from './OutsideMailDialog';

const Flatpickr = lazy(() => import('react-flatpickr'));

const MAIL_PAGE_SIZE_OPTIONS: SingleOption[] = [
    { label: '10', value: '10' },
    { label: '25', value: '25' },
    { label: '50', value: '50' },
    { label: '100', value: '100' },
];

const USER_PAGE_LIMIT = 50;
const SEARCH_DELAY_MS = 400;
const EMPTY_MAIL_MESSAGE = 'Outside-domain emails are not available yet.';

interface OutsideMailUser {
    id: string;
    name: string;
    email: string;
    domain: string;
    initial: string;
    status: 'active' | 'inactive';
}

type OutsideMailMessage = OutsideMailPreview;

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

const normalizeUser = (raw: any): OutsideMailUser | null => {
    const id = typeof raw?.id === 'string' ? raw.id.trim() : '';
    if (!id) return null;
    const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
    const email = typeof raw?.email === 'string' ? raw.email.trim() : '';
    const initialSource = typeof raw?.initial === 'string' ? raw.initial.trim() : '';
    return {
        id,
        name: name || email || 'User',
        email,
        domain: typeof raw?.domain === 'string' ? raw.domain.trim() : '',
        initial: (initialSource || name || email || 'U').charAt(0).toUpperCase(),
        status: raw?.status === 'inactive' ? 'inactive' : 'active',
    };
};

const normalizeEmail = (raw: any, index: number): OutsideMailMessage => {
    const outsideAddresses = Array.isArray(raw?.outsideAddresses)
        ? raw.outsideAddresses.filter((address: unknown): address is string => typeof address === 'string' && address.trim() !== '')
        : [];
    return {
        id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id : `outside-mail-${index}`,
        from: typeof raw?.from === 'string' ? raw.from : '',
        to: typeof raw?.to === 'string' ? raw.to : '',
        cc: typeof raw?.cc === 'string' ? raw.cc : '',
        bcc: typeof raw?.bcc === 'string' ? raw.bcc : '',
        subject: typeof raw?.subject === 'string' ? raw.subject : '',
        outsideDomain: typeof raw?.outsideDomain === 'string' ? raw.outsideDomain : '',
        outsideAddresses,
        date: typeof raw?.date === 'string' && raw.date ? raw.date : null,
        body: typeof raw?.body === 'string' ? raw.body : (typeof raw?.html === 'string' ? raw.html : ''),
        bodyText: typeof raw?.bodyText === 'string' ? raw.bodyText : (typeof raw?.text === 'string' ? raw.text : ''),
    };
};

const displayDate = (value: string | null): string => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
};

const rangeLabel = (page: number, limit: number, total: number): string => {
    const start = total === 0 ? 0 : (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);
    return `${start}–${end} of ${total}`;
};

const AdminOutsideMail = () => {
    const { isDesktop } = useScreen();
    const [users, setUsers] = useState<OutsideMailUser[]>([]);
    const [usersLoading, setUsersLoading] = useState(true);
    const [usersError, setUsersError] = useState('');
    const [userSearch, setUserSearch] = useState('');
    const [userQuery, setUserQuery] = useState('');
    const [userPage, setUserPage] = useState(1);
    const [userTotal, setUserTotal] = useState(0);
    const userQueryRef = useRef(userQuery);
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [detailUser, setDetailUser] = useState<OutsideMailUser | null>(null);
    const [isUserListOpen, setIsUserListOpen] = useState(true);
    const [direction, setDirection] = useState<OutsideMailType>('sent');
    const [emails, setEmails] = useState<OutsideMailMessage[]>([]);
    const [emailsLoading, setEmailsLoading] = useState(false);
    const [emailError, setEmailError] = useState('');
    const [mailSearch, setMailSearch] = useState('');
    const [mailQuery, setMailQuery] = useState('');
    const [mailDomainDraft, setMailDomainDraft] = useState('');
    const [mailAddressDraft, setMailAddressDraft] = useState('');
    const [mailSubjectDraft, setMailSubjectDraft] = useState('');
    const [mailDateRangeDraft, setMailDateRangeDraft] = useState<Date[]>([]);
    const [mailDomain, setMailDomain] = useState('');
    const [mailAddress, setMailAddress] = useState('');
    const [mailSubject, setMailSubject] = useState('');
    const [mailStartDate, setMailStartDate] = useState('');
    const [mailEndDate, setMailEndDate] = useState('');
    const [mailFilterError, setMailFilterError] = useState('');
    const [isMailFilterOpen, setIsMailFilterOpen] = useState(false);
    const [pageSize, setPageSize] = useState(MAIL_PAGE_SIZE_OPTIONS[0].value);
    const [mailPage, setMailPage] = useState(1);
    const [mailTotal, setMailTotal] = useState(0);
    const [openEmail, setOpenEmail] = useState<OutsideMailMessage | null>(null);
    const mailQueryRef = useRef(mailQuery);
    const mailFilterRef = useRef<HTMLDivElement | null>(null);
    const mountMailFilterMonthDropdown = useFlatpickrMonthDropdown(0);
    const mountMailFilterMonthDropdownRef = useRef(mountMailFilterMonthDropdown);
    mountMailFilterMonthDropdownRef.current = mountMailFilterMonthDropdown;

    const mailFilterDateOptions = useMemo(() => ({
        mode: 'range' as const,
        dateFormat: 'd-m-Y',
        allowInput: true,
        closeOnSelect: false,
        onReady: (_dates: Date[], _str: string, instance: any) => {
            mountMailFilterMonthDropdownRef.current(instance);
        },
    }), []);

    userQueryRef.current = userQuery;
    mailQueryRef.current = mailQuery;

    const hasMailFilters = !!mailDomain || !!mailAddress || !!mailSubject || !!mailStartDate || !!mailEndDate;
    const pageSizeNum = Number(pageSize) || 25;
    const userTotalPages = Math.max(1, Math.ceil(userTotal / USER_PAGE_LIMIT) || 1);
    const mailTotalPages = Math.max(1, Math.ceil(mailTotal / pageSizeNum) || 1);

    useEffect(() => {
        const handle = setTimeout(() => {
            const next = userSearch.trim();
            if (userQueryRef.current === next) return;
            setUserPage(1);
            setUserQuery(next);
        }, SEARCH_DELAY_MS);
        return () => clearTimeout(handle);
    }, [userSearch]);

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
        const onPointerDown = (event: MouseEvent) => {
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

        const loadUsers = async () => {
            setUsersLoading(true);
            setUsersError('');
            try {
                const response = await adminGetOutsideMailUsers({
                    search: userQuery || undefined,
                    page: userPage,
                    limit: USER_PAGE_LIMIT,
                });
                if (cancelled) return;

                if (response?.statusCode && response.statusCode !== 200) {
                    setUsers([]);
                    setUserTotal(0);
                    setUsersError(apiErrorMessage(response, 'Users could not be loaded.'));
                    return;
                }

                const payload = response?.data ?? {};
                const nextUsers = (Array.isArray(payload.users) ? payload.users : [])
                    .map(normalizeUser)
                    .filter((user: OutsideMailUser | null): user is OutsideMailUser => user !== null);
                const total = Number(payload.total ?? nextUsers.length) || 0;
                setUsers(nextUsers);
                setUserTotal(total);

                const maxPage = Math.max(1, Math.ceil(total / USER_PAGE_LIMIT) || 1);
                if (userPage > maxPage) setUserPage(maxPage);
            } catch (error) {
                console.error('Failed to load outside-mail users', error);
                if (!cancelled) {
                    setUsers([]);
                    setUserTotal(0);
                    setUsersError('Users could not be loaded.');
                }
            } finally {
                if (!cancelled) setUsersLoading(false);
            }
        };

        loadUsers();
        return () => {
            cancelled = true;
        };
    }, [userQuery, userPage]);

    useEffect(() => {
        if (!selectedUserId) {
            setEmails([]);
            setMailTotal(0);
            setEmailError('');
            setEmailsLoading(false);
            return;
        }

        let cancelled = false;

        const loadEmails = async () => {
            setEmailsLoading(true);
            setEmailError('');
            try {
                const response = await adminGetOutsideMail({
                    userId: selectedUserId,
                    type: direction,
                    search: mailQuery,
                    domain: mailDomain || undefined,
                    address: mailAddress || undefined,
                    subject: mailSubject || undefined,
                    startDate: mailStartDate || undefined,
                    endDate: mailEndDate || undefined,
                    page: mailPage,
                    limit: pageSizeNum,
                });

                if (cancelled) return;

                if (response?.statusCode && response.statusCode !== 200) {
                    setEmails([]);
                    setMailTotal(0);
                    setEmailError(apiErrorMessage(response, 'Outside-domain emails could not be loaded.'));
                    return;
                }

                const payload = response?.data ?? {};
                const nextUser = normalizeUser(payload.user);
                if (nextUser && nextUser.id === selectedUserId) setDetailUser(nextUser);

                const nextEmails = (Array.isArray(payload.emails) ? payload.emails : [])
                    .map(normalizeEmail);
                const total = Number(payload.total ?? nextEmails.length) || 0;
                setEmails(nextEmails);
                setMailTotal(total);

                const maxPage = Math.max(1, Math.ceil(total / pageSizeNum) || 1);
                if (mailPage > maxPage) setMailPage(maxPage);
            } catch (error) {
                console.error('Failed to load outside mail', error);
                if (!cancelled) {
                    setEmails([]);
                    setMailTotal(0);
                    setEmailError('Outside-domain emails could not be loaded.');
                }
            } finally {
                if (!cancelled) setEmailsLoading(false);
            }
        };

        loadEmails();
        return () => {
            cancelled = true;
        };
    }, [selectedUserId, direction, mailQuery, mailDomain, mailAddress, mailSubject, mailStartDate, mailEndDate, mailPage, pageSizeNum]);

    useEffect(() => {
        if (!isDesktop && selectedUserId) {
            setIsUserListOpen(false);
        }
        if (isDesktop) {
            setIsUserListOpen(true);
        }
    }, [isDesktop, selectedUserId]);

    const clearMailFiltersState = () => {
        setMailDomainDraft('');
        setMailAddressDraft('');
        setMailSubjectDraft('');
        setMailDateRangeDraft([]);
        setMailDomain('');
        setMailAddress('');
        setMailSubject('');
        setMailStartDate('');
        setMailEndDate('');
        setMailFilterError('');
        setIsMailFilterOpen(false);
    };

    const selectUser = (user: OutsideMailUser) => {
        if (user.id !== selectedUserId) {
            setSelectedUserId(user.id);
            setDetailUser(user);
            setDirection('sent');
            setMailSearch('');
            setMailQuery('');
            setMailPage(1);
            clearMailFiltersState();
            setEmails([]);
            setMailTotal(0);
            setEmailError('');
        }
        if (!isDesktop) setIsUserListOpen(false);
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
        setMailDomainDraft(mailDomain);
        setMailAddressDraft(mailAddress);
        setMailSubjectDraft(mailSubject);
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
        const nextDomain = mailDomainDraft.trim();
        const nextAddress = mailAddressDraft.trim();
        const nextSubject = mailSubjectDraft.trim();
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
        setMailDomain(nextDomain);
        setMailAddress(nextAddress);
        setMailSubject(nextSubject);
        setMailStartDate(nextStart);
        setMailEndDate(nextEnd);
        setMailPage(1);
        setIsMailFilterOpen(false);
    };

    const emptyCopy = mailQuery || hasMailFilters ? 'No emails match this search.' : EMPTY_MAIL_MESSAGE;
    const isDetailOpen = !isDesktop && !isUserListOpen && !!selectedUserId;

    return (
        <div className={`admin-outside-mail ${isDetailOpen ? 'admin-outside-mail--detail' : ''}`}>
            <aside className="admin-outside-mail__users">
                <div className="admin-outside-mail__user-search">
                    <img src={searchIcon} alt="" />
                    <input
                        type="search"
                        className="form-control"
                        placeholder="Search users"
                        value={userSearch}
                        onChange={(event) => setUserSearch(event.target.value)}
                    />
                </div>
                <div className="admin-outside-mail__user-list">
                    {usersLoading ? (
                        <p className="admin-outside-mail__empty">Loading users…</p>
                    ) : usersError ? (
                        <p className="admin-outside-mail__empty">{usersError}</p>
                    ) : users.length === 0 ? (
                        <p className="admin-outside-mail__empty">No users found</p>
                    ) : (
                        users.map((user) => {
                            const isActive = user.id === selectedUserId;
                            return (
                                <button
                                    key={user.id}
                                    type="button"
                                    className={`admin-outside-user ${isActive ? 'active' : ''}`}
                                    onClick={() => selectUser(user)}
                                >
                                    <span className="mail-profile-label">{user.initial}</span>
                                    <span className="admin-outside-user__text">
                                        <span className="mail-received-name">{user.name}</span>
                                        <span className="mail-received-subject">{user.email}</span>
                                    </span>
                                </button>
                            );
                        })
                    )}
                </div>
                {userTotal > USER_PAGE_LIMIT && (
                    <div className="admin-outside-mail__user-pager">
                        <button
                            type="button"
                            className="btn hover-link icon-hover-effect"
                            disabled={userPage <= 1 || usersLoading}
                            onClick={() => setUserPage((page) => Math.max(1, page - 1))}
                        >
                            <img src={chevronLeftIconBig} alt="Previous users" />
                        </button>
                        <span>{rangeLabel(userPage, USER_PAGE_LIMIT, userTotal)}</span>
                        <button
                            type="button"
                            className="btn hover-link icon-hover-effect"
                            disabled={userPage >= userTotalPages || usersLoading}
                            onClick={() => setUserPage((page) => Math.min(userTotalPages, page + 1))}
                        >
                            <img src={chevronRightIconBig} alt="Next users" />
                        </button>
                    </div>
                )}
            </aside>

            <section className="admin-outside-mail__detail">
                {!isDesktop && (
                    <button
                        type="button"
                        className="admin-outside-mail__back"
                        onClick={() => setIsUserListOpen(true)}
                    >
                        <img src={chevronLeftIconBig} alt="" />
                        Users
                    </button>
                )}

                {!detailUser ? (
                    <p className="admin-outside-mail__empty admin-outside-mail__empty--panel">
                        Select a user to see mail sent to and received from outside their domain.
                    </p>
                ) : (
                    <>
                        <div className="admin-outside-mail__toolbar">
                            <div className="admin-outside-mail__tabs" role="tablist" aria-label="Outside-domain mail">
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={direction === 'sent'}
                                    className={`admin-outside-mail__tab ${direction === 'sent' ? 'active' : ''}`}
                                    onClick={() => changeDirection('sent')}
                                >
                                    Sent outside
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={direction === 'received'}
                                    className={`admin-outside-mail__tab ${direction === 'received' ? 'active' : ''}`}
                                    onClick={() => changeDirection('received')}
                                >
                                    Received outside
                                </button>
                            </div>
                            <div className="admin-outside-mail__toolbar-end">
                                <div className="admin-outside-mail__email-search admin-outside-mail__email-search--filter" ref={mailFilterRef}>
                                    <img src={searchIcon} alt="" />
                                    <input
                                        type="search"
                                        className="form-control"
                                        placeholder="Search emails"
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
                                                            placeholder="e.g. gmail.com"
                                                            value={mailDomainDraft}
                                                            onChange={(event) => setMailDomainDraft(event.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                                <div className="form-group form-row">
                                                    <label className="control-label" htmlFor="outside-mail-address-filter">Email</label>
                                                    <div className="input-control">
                                                        <input
                                                            id="outside-mail-address-filter"
                                                            type="search"
                                                            className="form-control"
                                                            placeholder="Sender or receiver"
                                                            value={mailAddressDraft}
                                                            onChange={(event) => setMailAddressDraft(event.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                                <div className="form-group form-row">
                                                    <label className="control-label" htmlFor="outside-mail-subject-filter">Subject</label>
                                                    <div className="input-control">
                                                        <input
                                                            id="outside-mail-subject-filter"
                                                            type="search"
                                                            className="form-control"
                                                            placeholder="Filter by subject"
                                                            value={mailSubjectDraft}
                                                            onChange={(event) => setMailSubjectDraft(event.target.value)}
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
                                <div className="admin-page-size">
                                    <div className="input-control" style={{ width: '68px' }}>
                                        <Select2Wrapper
                                            value={pageSize}
                                            onChange={handlePageSizeChange}
                                            options={MAIL_PAGE_SIZE_OPTIONS}
                                            placeholder="25"
                                            isMulti={false}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="admin-outside-mail__table-scroll">
                            <table className="admin-outside-table">
                                <thead>
                                    <tr>
                                        {direction === 'received' && (
                                            <th><span className="admin-outside-table__head-label">Sender</span></th>
                                        )}
                                        {direction === 'sent' && (
                                            <th><span className="admin-outside-table__head-label">Receiver</span></th>
                                        )}
                                        <th><span className="admin-outside-table__head-label">Subject</span></th>
                                        <th><span className="admin-outside-table__head-label">Outside domain</span></th>
                                        <th><span className="admin-outside-table__head-label">Date</span></th>
                                        <th className="view">
                                            <span className="admin-outside-table__head-label">View</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {emailsLoading ? (
                                        <tr>
                                            <td colSpan={5} className="admin-outside-table__status">Loading emails…</td>
                                        </tr>
                                    ) : emailError ? (
                                        <tr>
                                            <td colSpan={5} className="admin-outside-table__status">{emailError}</td>
                                        </tr>
                                    ) : emails.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="admin-outside-table__status">{emptyCopy}</td>
                                        </tr>
                                    ) : (
                                        emails.map((email) => {
                                            const address = direction === 'sent' ? email.to : email.from;
                                            const domainTitle = email.outsideAddresses.join(', ') || email.outsideDomain;
                                            return (
                                                <tr key={email.id}>
                                                    <td className="is-external" title={address}>
                                                        {address || '—'}
                                                    </td>
                                                    <td className="subject" title={email.subject}>{email.subject || '—'}</td>
                                                    <td className="domain" title={domainTitle}>
                                                        {email.outsideDomain ? (
                                                            <span className="admin-outside-domain">{email.outsideDomain}</span>
                                                        ) : '—'}
                                                    </td>
                                                    <td className="date">{displayDate(email.date)}</td>
                                                    <td className="view">
                                                        <button
                                                            type="button"
                                                            className="btn hover-link icon-hover-effect admin-outside-view-btn"
                                                            aria-label="View email"
                                                            onClick={() => setOpenEmail(email)}
                                                        >
                                                            <InteractiveIcon
                                                                defaultIcon={viewIcon}
                                                                hoverIcon={viewIconHover}
                                                                activeIcon=""
                                                                isActive={false}
                                                                alt=""
                                                                className="interactive-icon hover-image"
                                                                renderAs="img"
                                                                tooltip="View email"
                                                            />
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="d-flex align-items-center justify-content-end pt-3 admin-pagination-row">
                            <div className="pagination-box d-flex align-items-center">
                                <div className="d-flex align-items-center pagination-btn-box">
                                    <button
                                        type="button"
                                        className="btn hover-link icon-hover-effect"
                                        disabled={mailPage <= 1 || emailsLoading}
                                        onClick={() => setMailPage((page) => Math.max(1, page - 1))}
                                    >
                                        <img className="hover-image" src={chevronLeftIconBig} alt="Previous" />
                                    </button>
                                    <button
                                        type="button"
                                        className="btn hover-link icon-hover-effect"
                                        disabled={mailPage >= mailTotalPages || mailTotal === 0 || emailsLoading}
                                        onClick={() => setMailPage((page) => Math.min(mailTotalPages, page + 1))}
                                    >
                                        <img className="hover-image" src={chevronRightIconBig} alt="Next" />
                                    </button>
                                </div>
                                <ul className="pagination-cus">
                                    <li className="pagination-count">
                                        <span className="email-count">{rangeLabel(mailPage, pageSizeNum, mailTotal)}</span>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </>
                )}
            </section>
            {openEmail && selectedUserId && (
                <OutsideMailDialog
                    userId={selectedUserId}
                    email={openEmail}
                    onClose={() => setOpenEmail(null)}
                />
            )}
        </div>
    );
};

export default AdminOutsideMail;
