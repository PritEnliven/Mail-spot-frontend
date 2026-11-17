import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import { showError, showSuccess } from '@components/ui/toast/toastNotification';
import { useAdminUI } from '@context/AdminUIContext';
import { useScreen } from '@context/ScreenContext';
import chevronLeftIconBig from '@images/chevron-left-icon-big.svg';
import chevronRightIconBig from '@images/chevron-right-icon-big.svg';
import searchIcon from '@images/search-icon.svg';
import trashIcon from '@images/trash-icon.svg';
import trashIconHover from '@images/trash-icon-hover.svg';
import viewIcon from '@images/view-icon.svg';
import viewIconHover from '@images/view-icon-hover.svg';
import {
    adminDeleteGroup,
    adminGetAiGroupRuleGroups,
    adminGetAiGroupRuleMail,
    adminGetAiRuleMail,
    adminGetAiRuleUsers,
    adminGetGroups,
    getAdminSettings,
} from '@services/adminService/adminService';
import { useEffect, useRef, useState } from 'react';
import AiRuleMailDialog, { type AiRuleMailPreview } from './AiRuleMailDialog';
import ManageGroupsModal from './ManageGroupsModal';
import { apiErrorMessage, isSuccess, readGroups, readId, type RuleGroup } from './groupRuleModel';

const MAIL_PAGE_SIZE_OPTIONS: SingleOption[] = [
    { label: '10', value: '10' },
    { label: '25', value: '25' },
    { label: '50', value: '50' },
    { label: '100', value: '100' },
];

const GROUP_PAGE_LIMIT = 50;
const SEARCH_DELAY_MS = 400;

type ViolationView = 'users' | 'groups';

interface ViolationUser {
    id: string;
    name: string;
    email: string;
    initial: string;
    violationCount: number;
}

const normalizeViolationUser = (raw: any): ViolationUser | null => {
    const id = readId(raw);
    if (!id) return null;
    const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
    const email = typeof raw?.email === 'string' ? raw.email.trim() : '';
    const initialSource = typeof raw?.initial === 'string' ? raw.initial.trim() : '';
    return {
        id,
        name: name || email || 'User',
        email,
        initial: (initialSource || name || email || 'U').charAt(0).toUpperCase(),
        violationCount: Number(raw?.violationCount) || 0,
    };
};

const memberLabel = (count: number): string => (count === 1 ? '1 member' : `${count} members`);

const violationLabel = (count: number): string => {
    if (!count) return '';
    return count === 1 ? '1 violation' : `${count} violations`;
};

const normalizeEmail = (raw: any, index: number): AiRuleMailPreview => {
    const userId = readId(raw?.user) || (typeof raw?.userId === 'string' ? raw.userId.trim() : '')
        || (typeof raw?.senderId === 'string' ? raw.senderId.trim() : '');
    return {
        id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id : `ai-rule-${index}`,
        userId,
        from: typeof raw?.from === 'string' ? raw.from : '',
        to: typeof raw?.to === 'string' ? raw.to : '',
        cc: typeof raw?.cc === 'string' ? raw.cc : '',
        bcc: typeof raw?.bcc === 'string' ? raw.bcc : '',
        subject: typeof raw?.subject === 'string' ? raw.subject : '',
        reason: typeof raw?.reason === 'string' ? raw.reason : '',
        date: typeof raw?.date === 'string' && raw.date ? raw.date : null,
        body: typeof raw?.body === 'string' ? raw.body : '',
        bodyText: typeof raw?.bodyText === 'string' ? raw.bodyText : '',
    };
};

const displayDate = (value: string | null): string => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

const rangeLabel = (page: number, limit: number, total: number): string => {
    const start = total === 0 ? 0 : (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);
    return `${start}–${end} of ${total}`;
};

const AdminAiRuleMail = () => {
    const { isDesktop } = useScreen();
    const { openModal } = useAdminUI();
    const [view, setView] = useState<ViolationView>('users');
    const [users, setUsers] = useState<ViolationUser[]>([]);
    const [usersLoading, setUsersLoading] = useState(true);
    const [usersError, setUsersError] = useState('');
    const [userSearch, setUserSearch] = useState('');
    const [userQuery, setUserQuery] = useState('');
    const [userPage, setUserPage] = useState(1);
    const [userTotal, setUserTotal] = useState(0);
    const userQueryRef = useRef('');
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [detailUser, setDetailUser] = useState<ViolationUser | null>(null);
    const [deletingGroup, setDeletingGroup] = useState(false);
    const [groupModal, setGroupModal] = useState<'create' | 'manage' | null>(null);
    const [groups, setGroups] = useState<RuleGroup[]>([]);
    const [groupsLoading, setGroupsLoading] = useState(true);
    const [groupsError, setGroupsError] = useState('');
    const [groupSearch, setGroupSearch] = useState('');
    const [groupQuery, setGroupQuery] = useState('');
    const [groupPage, setGroupPage] = useState(1);
    const [groupTotal, setGroupTotal] = useState(0);
    const groupQueryRef = useRef(groupQuery);
    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
    const [detailGroup, setDetailGroup] = useState<RuleGroup | null>(null);
    const [rulePrompt, setRulePrompt] = useState('');
    const [isUserListOpen, setIsUserListOpen] = useState(true);
    const [emails, setEmails] = useState<AiRuleMailPreview[]>([]);
    const [emailsLoading, setEmailsLoading] = useState(false);
    const [emailError, setEmailError] = useState('');
    const [ruleConfigured, setRuleConfigured] = useState(true);
    const [ruleMessage, setRuleMessage] = useState('');
    const [mailSearch, setMailSearch] = useState('');
    const [mailQuery, setMailQuery] = useState('');
    const [pageSize, setPageSize] = useState(MAIL_PAGE_SIZE_OPTIONS[1].value);
    const [mailPage, setMailPage] = useState(1);
    const [mailTotal, setMailTotal] = useState(0);
    const [openEmail, setOpenEmail] = useState<AiRuleMailPreview | null>(null);
    const [groupListVersion, setGroupListVersion] = useState(0);
    const [mailListVersion, setMailListVersion] = useState(0);
    const mailQueryRef = useRef(mailQuery);

    groupQueryRef.current = groupQuery;
    userQueryRef.current = userQuery;
    mailQueryRef.current = mailQuery;

    const pageSizeNum = Number(pageSize) || 25;
    const groupTotalPages = Math.max(1, Math.ceil(groupTotal / GROUP_PAGE_LIMIT) || 1);
    const userTotalPages = Math.max(1, Math.ceil(userTotal / GROUP_PAGE_LIMIT) || 1);
    const mailTotalPages = Math.max(1, Math.ceil(mailTotal / pageSizeNum) || 1);
    const selectedId = view === 'groups' ? selectedGroupId : selectedUserId;

    useEffect(() => {
        const handle = setTimeout(() => {
            const next = groupSearch.trim();
            if (groupQueryRef.current === next) return;
            setGroupPage(1);
            setGroupQuery(next);
        }, SEARCH_DELAY_MS);
        return () => clearTimeout(handle);
    }, [groupSearch]);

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
        let cancelled = false;
        const loadRule = async () => {
            try {
                const settingsResponse = await getAdminSettings({ isAdmin: true, userId: null, role: 'admin' });
                if (cancelled) return;
                const settingsPrompt = typeof settingsResponse?.data?.aiRulePrompt === 'string'
                    ? settingsResponse.data.aiRulePrompt.trim()
                    : '';
                setRulePrompt(settingsPrompt);
            } catch (error) {
                console.error('Failed to load group rule', error);
            }
        };
        loadRule();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        let cancelled = false;
        const loadGroups = async () => {
            setGroupsLoading(true);
            setGroupsError('');
            try {
                const [directoryResponse, monitoredResponse] = await Promise.all([
                    adminGetGroups({
                        search: groupQuery || undefined,
                        page: groupPage,
                        limit: GROUP_PAGE_LIMIT,
                    }),
                    adminGetAiGroupRuleGroups({
                        search: groupQuery || undefined,
                        page: 1,
                        limit: 200,
                    }),
                ]);
                if (cancelled) return;
                if (!isSuccess(directoryResponse)) {
                    setGroups([]);
                    setGroupTotal(0);
                    setGroupsError(apiErrorMessage(directoryResponse, 'Groups could not be loaded.'));
                    return;
                }
                const { groups: directory, total } = readGroups(directoryResponse);
                const monitored = isSuccess(monitoredResponse) ? readGroups(monitoredResponse).groups : [];
                const monitoredById = new Map(monitored.map((group) => [group.id, group]));
                const nextGroups = directory.map((group) => {
                    const match = monitoredById.get(group.id);
                    if (!match) return group;
                    return {
                        ...group,
                        memberCount: match.memberCount || group.memberCount,
                        violationCount: match.violationCount,
                        rulePrompt: match.rulePrompt || group.rulePrompt,
                    };
                });
                setGroups(nextGroups);
                setDetailGroup((current) => {
                    if (!current) return current;
                    const fresh = nextGroups.find((group) => group.id === current.id);
                    if (!fresh) return current;
                    return { ...fresh, rulePrompt: fresh.rulePrompt || current.rulePrompt };
                });
                setGroupTotal(total);
                const maxPage = Math.max(1, Math.ceil(total / GROUP_PAGE_LIMIT) || 1);
                if (groupPage > maxPage) setGroupPage(maxPage);
            } catch (error) {
                console.error('Failed to load rule groups', error);
                if (!cancelled) {
                    setGroups([]);
                    setGroupTotal(0);
                    setGroupsError('Groups could not be loaded.');
                }
            } finally {
                if (!cancelled) setGroupsLoading(false);
            }
        };
        loadGroups();
        return () => {
            cancelled = true;
        };
    }, [groupQuery, groupPage, groupListVersion]);

    useEffect(() => {
        if (view !== 'users') return;
        let cancelled = false;
        const loadUsers = async () => {
            setUsersLoading(true);
            setUsersError('');
            try {
                const response = await adminGetAiRuleUsers({
                    search: userQuery || undefined,
                    page: userPage,
                    limit: GROUP_PAGE_LIMIT,
                });
                if (cancelled) return;
                if (!isSuccess(response)) {
                    setUsers([]);
                    setUserTotal(0);
                    setUsersError(apiErrorMessage(response, 'Users could not be loaded.'));
                    return;
                }
                const rows = Array.isArray(response?.data?.users) ? response.data.users : (Array.isArray(response?.data) ? response.data : []);
                const nextUsers = rows.map(normalizeViolationUser).filter((user: ViolationUser | null): user is ViolationUser => !!user);
                const total = Number(response?.data?.total ?? nextUsers.length) || 0;
                setUsers(nextUsers);
                setUserTotal(total);
                const maxPage = Math.max(1, Math.ceil(total / GROUP_PAGE_LIMIT) || 1);
                if (userPage > maxPage) setUserPage(maxPage);
            } catch (error) {
                console.error('Failed to load rule users', error);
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
    }, [view, userQuery, userPage, groupListVersion]);

    useEffect(() => {
        if (!selectedId) {
            setEmails([]);
            setMailTotal(0);
            setEmailError('');
            setEmailsLoading(false);
            setRuleConfigured(true);
            setRuleMessage('');
            return;
        }
        const activeId = selectedId;
        let cancelled = false;
        const loadEmails = async () => {
            setEmailsLoading(true);
            setEmailError('');
            try {
                const response = view === 'groups'
                    ? await adminGetAiGroupRuleMail({
                        groupId: activeId,
                        search: mailQuery,
                        page: mailPage,
                        limit: pageSizeNum,
                    })
                    : await adminGetAiRuleMail({
                        userId: activeId,
                        search: mailQuery,
                        page: mailPage,
                        limit: pageSizeNum,
                    });
                if (cancelled) return;
                if (!isSuccess(response)) {
                    setEmails([]);
                    setMailTotal(0);
                    setRuleConfigured(true);
                    setEmailError(apiErrorMessage(response, 'Rule violations could not be loaded.'));
                    return;
                }
                const payload = response?.data ?? {};
                const groupRule = view === 'groups'
                    ? (typeof payload.rulePrompt === 'string' ? payload.rulePrompt.trim() : '')
                        || (typeof payload.rule?.prompt === 'string' ? payload.rule.prompt.trim() : '')
                    : '';
                if (view === 'groups' && groupRule) {
                    setDetailGroup((current) => (
                        current && current.id === activeId ? { ...current, rulePrompt: groupRule } : current
                    ));
                    setGroups((current) => current.map((group) => (
                        group.id === activeId ? { ...group, rulePrompt: groupRule } : group
                    )));
                }
                const configured = payload.configured !== false || !!groupRule;
                setRuleConfigured(configured);
                setRuleMessage(typeof payload.message === 'string' ? payload.message : '');
                const nextEmails = configured
                    ? (Array.isArray(payload.emails) ? payload.emails : []).map(normalizeEmail)
                    : [];
                const total = configured ? (Number(payload.total ?? nextEmails.length) || 0) : 0;
                setEmails(nextEmails);
                setMailTotal(total);
                const maxPage = Math.max(1, Math.ceil(total / pageSizeNum) || 1);
                if (mailPage > maxPage) setMailPage(maxPage);
            } 
            catch (error) {
                console.error('Failed to load AI rule mail', error);
                if (!cancelled) {
                    setEmails([]);
                    setMailTotal(0);
                    setEmailError('Rule violations could not be loaded.');
                }
            } 
            finally {
                if (!cancelled) setEmailsLoading(false);
            }
        };
        loadEmails();
        return () => {
            cancelled = true;
        };
    }, [view, selectedId, mailQuery, mailPage, pageSizeNum, mailListVersion]);

    useEffect(() => {
        if (!isDesktop && selectedId) setIsUserListOpen(false);
        if (isDesktop) setIsUserListOpen(true);
    }, [isDesktop, selectedId]);

    const selectGroup = (group: RuleGroup) => {
        if (group.id !== selectedGroupId) {
            setSelectedGroupId(group.id);
            setDetailGroup(group);
            setMailSearch('');
            setMailQuery('');
            setMailPage(1);
            setEmails([]);
            setMailTotal(0);
            setEmailError('');
            setRuleConfigured(true);
            setRuleMessage('');
        }
        if (!isDesktop) setIsUserListOpen(false);
    };

    const selectUser = (user: ViolationUser) => {
        if (user.id !== selectedUserId) {
            setSelectedUserId(user.id);
            setDetailUser(user);
            setMailSearch('');
            setMailQuery('');
            setMailPage(1);
            setEmails([]);
            setMailTotal(0);
            setEmailError('');
            setRuleConfigured(true);
            setRuleMessage('');
        }
        if (!isDesktop) setIsUserListOpen(false);
    };

    const changeView = (next: ViolationView) => {
        if (next === view) return;
        setView(next);
        setMailSearch('');
        setMailQuery('');
        setMailPage(1);
        setEmails([]);
        setMailTotal(0);
        setEmailError('');
        setRuleConfigured(true);
        setRuleMessage('');
    };

    const forgetGroup = (groupId: string) => {
        if (selectedGroupId !== groupId) return;
        setSelectedGroupId(null);
        setDetailGroup(null);
        setEmails([]);
        setMailTotal(0);
        setEmailError('');
        setMailPage(1);
    };

    const deleteSelectedGroup = () => {
        if (!detailGroup || deletingGroup) return;
        const groupId = detailGroup.id;
        const groupName = detailGroup.name;
        openModal('deleteConfirmation', {
            message: `Are you sure you want to delete ${groupName}?`,
            onConfirm: async () => {
                setDeletingGroup(true);
                try {
                    const response = await adminDeleteGroup(groupId);
                    if (!isSuccess(response)) {
                        const message = apiErrorMessage(response, 'The group could not be deleted.');
                        showError(message);
                        throw new Error(message);
                    }
                    showSuccess('Group deleted');
                    forgetGroup(groupId);
                    setGroupListVersion((version) => version + 1);
                } catch (error) {
                    if (error instanceof Error && error.message) throw error;
                    console.error('Failed to delete group', error);
                    showError('The group could not be deleted.');
                    throw error;
                } finally {
                    setDeletingGroup(false);
                }
            },
        });
    };

    const isDetailOpen = !isDesktop && !isUserListOpen && !!selectedId;
    const shownRule = view === 'groups' ? (detailGroup?.rulePrompt || '') : rulePrompt;
    const emptyCopy = !ruleConfigured
        ? (ruleMessage || (view === 'groups'
            ? 'No rule is applied to this group.'
            : 'No default rule yet. Add one in Settings.'))
        : mailQuery
            ? 'No emails match this search.'
            : view === 'groups'
                ? 'No emails in this group have broken the rule yet.'
                : 'No emails from this user have broken the rule yet.';

    return (
        <div className={`admin-outside-mail ${isDetailOpen ? 'admin-outside-mail--detail' : ''}`}>
            <aside className="admin-outside-mail__users">
                <div className="admin-outside-mail__user-search">
                    <img src={searchIcon} alt="" />
                    <input
                        type="search"
                        className="form-control"
                        placeholder={view === 'groups' ? 'Search groups' : 'Search users'}
                        value={view === 'groups' ? groupSearch : userSearch}
                        onChange={(event) => (view === 'groups' ? setGroupSearch(event.target.value) : setUserSearch(event.target.value))}
                    />
                </div>
                <div className="admin-outside-mail__tabs admin-rule-view-tabs" role="tablist" aria-label="Violation list">
                    <button type="button" role="tab" aria-selected={view === 'users'} className={`admin-outside-mail__tab${view === 'users' ? ' active' : ''}`} onClick={() => changeView('users')}>
                        Users
                    </button>
                    <button type="button" role="tab" aria-selected={view === 'groups'} className={`admin-outside-mail__tab${view === 'groups' ? ' active' : ''}`} onClick={() => changeView('groups')}>
                        Groups
                    </button>
                </div>
                <div className="admin-outside-mail__user-list">
                    {view === 'groups' ? (
                        groupsLoading ? (
                            <p className="admin-outside-mail__empty">Loading groups…</p>
                        ) : groupsError ? (
                            <p className="admin-outside-mail__empty">{groupsError}</p>
                        ) : groups.length === 0 ? (
                            <p className="admin-outside-mail__empty">No groups yet</p>
                        ) : (
                            groups.map((group) => (
                                <button
                                    key={group.id}
                                    type="button"
                                    className={`admin-outside-user ${group.id === selectedGroupId ? 'active' : ''}`}
                                    onClick={() => selectGroup(group)}
                                >
                                    <span className="mail-profile-label">{group.name.charAt(0).toUpperCase()}</span>
                                    <span className="admin-outside-user__text">
                                        <span className="mail-received-name">{group.name}</span>
                                        <span className="mail-received-subject">
                                            {memberLabel(group.memberCount)}
                                            {` · ${violationLabel(group.violationCount) || '0 violations'}`}
                                        </span>
                                    </span>
                                </button>
                            ))
                        )
                    ) : usersLoading ? (
                        <p className="admin-outside-mail__empty">Loading users…</p>
                    ) : usersError ? (
                        <p className="admin-outside-mail__empty">{usersError}</p>
                    ) : users.length === 0 ? (
                        <p className="admin-outside-mail__empty">No users with violations</p>
                    ) : (
                        users.map((user) => (
                            <button
                                key={user.id}
                                type="button"
                                className={`admin-outside-user ${user.id === selectedUserId ? 'active' : ''}`}
                                onClick={() => selectUser(user)}
                            >
                                <span className="mail-profile-label">{user.initial}</span>
                                <span className="admin-outside-user__text">
                                    <span className="mail-received-name">{user.name}</span>
                                    <span className="mail-received-subject">
                                        {user.email}
                                        {violationLabel(user.violationCount) ? ` · ${violationLabel(user.violationCount)}` : ''}
                                    </span>
                                </span>
                            </button>
                        ))
                    )}
                </div>
                {view === 'groups' && groupTotal > GROUP_PAGE_LIMIT && (
                    <div className="admin-outside-mail__user-pager">
                        <button type="button" className="btn hover-link icon-hover-effect" disabled={groupPage <= 1 || groupsLoading} onClick={() => setGroupPage((page) => Math.max(1, page - 1))}>
                            <img src={chevronLeftIconBig} alt="Previous groups" />
                        </button>
                        <span>{rangeLabel(groupPage, GROUP_PAGE_LIMIT, groupTotal)}</span>
                        <button type="button" className="btn hover-link icon-hover-effect" disabled={groupPage >= groupTotalPages || groupsLoading} onClick={() => setGroupPage((page) => Math.min(groupTotalPages, page + 1))}>
                            <img src={chevronRightIconBig} alt="Next groups" />
                        </button>
                    </div>
                )}
                {view === 'users' && userTotal > GROUP_PAGE_LIMIT && (
                    <div className="admin-outside-mail__user-pager">
                        <button type="button" className="btn hover-link icon-hover-effect" disabled={userPage <= 1 || usersLoading} onClick={() => setUserPage((page) => Math.max(1, page - 1))}>
                            <img src={chevronLeftIconBig} alt="Previous users" />
                        </button>
                        <span>{rangeLabel(userPage, GROUP_PAGE_LIMIT, userTotal)}</span>
                        <button type="button" className="btn hover-link icon-hover-effect" disabled={userPage >= userTotalPages || usersLoading} onClick={() => setUserPage((page) => Math.min(userTotalPages, page + 1))}>
                            <img src={chevronRightIconBig} alt="Next users" />
                        </button>
                    </div>
                )}
                {view === 'groups' && (
                    <div className="admin-group-rule-sidebar-action">
                        <button type="button" className="btn-new admin-rule-create" onClick={() => setGroupModal('create')}>
                            + Create group rule
                        </button>
                    </div>
                )}
            </aside>
            <section className="admin-outside-mail__detail">
                {!isDesktop && (
                    <button type="button" className="admin-outside-mail__back" onClick={() => setIsUserListOpen(true)}>
                        <img src={chevronLeftIconBig} alt="" />
                        {view === 'groups' ? 'Groups' : 'Users'}
                    </button>
                )}
                {!selectedId ? (
                    <p className="admin-outside-mail__empty admin-outside-mail__empty--panel">
                        {view === 'groups'
                            ? 'Select a group to see emails that break the rule.'
                            : 'Select a user to see emails that break the rule.'}
                    </p>
                ) : (
                    <>
                        <div className="admin-rule-mail-head">
                            <div className="admin-rule-mail-head__copy">
                                {shownRule ? <p className="admin-outside-mail__rule">{shownRule}</p> : (
                                    <p className="admin-outside-mail__rule">
                                        {view === 'groups' ? 'No rule is applied to this group.' : 'No default rule yet. Add one in Settings.'}
                                    </p>
                                )}
                            </div>
                            {view === 'groups' && detailGroup && (
                                <div className="admin-rule-mail-head__actions">
                                    <button type="button" className="btn-new" onClick={() => setGroupModal('manage')}>Manage group rule</button>
                                    <button type="button" className="hover-link btn p-0 border-0 bg-transparent" onClick={deleteSelectedGroup} disabled={deletingGroup} aria-label="Delete group">
                                        <InteractiveIcon
                                            defaultIcon={trashIcon}
                                            hoverIcon={trashIconHover}
                                            activeIcon=""
                                            isActive={false}
                                            alt=""
                                            className="interactive-icon hover-image"
                                            renderAs="img"
                                            tooltip="Delete group"
                                        />
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="admin-outside-mail__toolbar">
                            <div className="admin-outside-mail__toolbar-end">
                                <div className="admin-outside-mail__email-search">
                                    <img src={searchIcon} alt="" />
                                    <input
                                        type="search"
                                        className="form-control"
                                        placeholder="Search emails"
                                        value={mailSearch}
                                        onChange={(event) => setMailSearch(event.target.value)}
                                    />
                                </div>
                                <div className="admin-page-size">
                                    <div className="input-control" style={{ width: '68px' }}>
                                        <Select2Wrapper
                                            value={pageSize}
                                            onChange={(value) => {
                                                if (!value || value === pageSize) return;
                                                setPageSize(value);
                                                setMailPage(1);
                                            }}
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
                                        <th><span className="admin-outside-table__head-label">Sender</span></th>
                                        <th><span className="admin-outside-table__head-label">Receiver</span></th>
                                        <th><span className="admin-outside-table__head-label">Subject</span></th>
                                        <th><span className="admin-outside-table__head-label">Reason</span></th>
                                        <th><span className="admin-outside-table__head-label">Date</span></th>
                                        <th className="view"><span className="admin-outside-table__head-label">View</span></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {emailsLoading ? (
                                        <tr><td colSpan={6} className="admin-outside-table__status">Loading emails…</td></tr>
                                    ) : emailError ? (
                                        <tr><td colSpan={6} className="admin-outside-table__status">{emailError}</td></tr>
                                    ) : emails.length === 0 ? (
                                        <tr><td colSpan={6} className="admin-outside-table__status">{emptyCopy}</td></tr>
                                    ) : emails.map((email) => (
                                        <tr key={email.id}>
                                            <td className="is-external" title={email.from}>{email.from || '—'}</td>
                                            <td className="is-external" title={email.to}>{email.to || '—'}</td>
                                            <td className="subject" title={email.subject}>{email.subject || '—'}</td>
                                            <td className="domain" title={email.reason}>{email.reason || '—'}</td>
                                            <td className="date">{displayDate(email.date)}</td>
                                            <td className="view">
                                                <button type="button" className="btn hover-link icon-hover-effect admin-outside-view-btn" aria-label="View email" onClick={() => setOpenEmail(email)}>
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
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="d-flex align-items-center justify-content-end pt-3 admin-pagination-row">                        
                            <div className="pagination-box d-flex align-items-center">
                                <div className="d-flex align-items-center pagination-btn-box">
                                    <button type="button" className="btn hover-link icon-hover-effect" disabled={mailPage <= 1 || emailsLoading} onClick={() => setMailPage((page) => Math.max(1, page - 1))}>
                                        <img className="hover-image" src={chevronLeftIconBig} alt="Previous" />
                                    </button>
                                    <button type="button" className="btn hover-link icon-hover-effect" disabled={mailPage >= mailTotalPages || mailTotal === 0 || emailsLoading} onClick={() => setMailPage((page) => Math.min(mailTotalPages, page + 1))}>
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
            {openEmail && (
                <AiRuleMailDialog userId={openEmail.userId || ''} email={openEmail} onClose={() => setOpenEmail(null)} />
            )}
            {groupModal && (
                <ManageGroupsModal
                    startCreating={groupModal === 'create'}
                    initialGroupId={groupModal === 'manage' ? detailGroup?.id : null}
                    onClose={() => setGroupModal(null)}
                    onChanged={(saved) => {
                        setGroupListVersion((version) => version + 1);
                        if (!saved?.id || !saved.rulePrompt) return;
                        const nextPrompt = saved.rulePrompt;
                        setGroups((current) => current.map((group) => (
                            group.id === saved.id ? { ...group, rulePrompt: nextPrompt } : group
                        )));
                        setDetailGroup((current) => (
                            current && current.id === saved.id ? { ...current, rulePrompt: nextPrompt } : current
                        ));
                        if (selectedGroupId === saved.id) setMailListVersion((version) => version + 1);
                    }}
                />
            )}
        </div>
    );
};

export default AdminAiRuleMail;
