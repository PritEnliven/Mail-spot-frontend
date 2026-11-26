import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import { useFlatpickrMonthDropdown } from '@components/ui/useFlatpickrMonthDropdown';
import { showError, showSuccess } from '@components/ui/toast/toastNotification';
import { useAdminUI } from '@context/AdminUIContext';
import { useScreen } from '@context/ScreenContext';
import chevronLeftIconBig from '@images/chevron-left-icon-big.svg';
import chevronRightIconBig from '@images/chevron-right-icon-big.svg';
import dateIcon from '@images/date-icon-16.svg';
import functionIcon from '@images/function-icon.svg';
import functionIconHover from '@images/function-icon-hover.svg';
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
import { formatDate, TimeFormat } from '@utils/dateUtil';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import AiRuleMailDialog, { type AiRuleMailPreview } from './AiRuleMailDialog';
import ManageGroupsModal from './ManageGroupsModal';
import { apiErrorMessage, isSuccess, readGroups, readId, type RuleGroup } from './groupRuleModel';

const Flatpickr = lazy(() => import('react-flatpickr'));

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
    groupName: string;
    groupNames: string[];
}

const parseOptionalCount = (value: string): number | undefined => {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    if (!/^\d+$/.test(trimmed)) return undefined;
    return Number(trimmed);
};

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

const normalizeGroupNames = (raw: any): string[] => {
    if (Array.isArray(raw?.groupNames)) {
        return raw.groupNames
            .filter((name: unknown): name is string => typeof name === 'string' && name.trim() !== '')
            .map((name: string) => name.trim());
    }
    if (typeof raw?.groupName === 'string' && raw.groupName.trim()) {
        return raw.groupName.split(',').map((name: string) => name.trim()).filter(Boolean);
    }
    return [];
};

const normalizeViolationUser = (raw: any): ViolationUser | null => {
    const id = readId(raw);
    if (!id) return null;
    const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
    const email = typeof raw?.email === 'string' ? raw.email.trim() : '';
    const initialSource = typeof raw?.initial === 'string' ? raw.initial.trim() : '';
    const groupNames = normalizeGroupNames(raw);
    const groupName = typeof raw?.groupName === 'string' && raw.groupName.trim()
        ? raw.groupName.trim()
        : groupNames.join(', ');
    return {
        id,
        name: name || email || 'User',
        email,
        initial: (initialSource || name || email || 'U').charAt(0).toUpperCase(),
        violationCount: Number(raw?.violationCount) || 0,
        groupName,
        groupNames,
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
    const [userGroupNameDraft, setUserGroupNameDraft] = useState('');
    const [userMinViolationsDraft, setUserMinViolationsDraft] = useState('');
    const [userMaxViolationsDraft, setUserMaxViolationsDraft] = useState('');
    const [userGroupName, setUserGroupName] = useState('');
    const [userMinViolations, setUserMinViolations] = useState<number | undefined>(undefined);
    const [userMaxViolations, setUserMaxViolations] = useState<number | undefined>(undefined);
    const [userFilterError, setUserFilterError] = useState('');
    const [isUserFilterOpen, setIsUserFilterOpen] = useState(false);
    const [userPage, setUserPage] = useState(1);
    const [userTotal, setUserTotal] = useState(0);
    const userQueryRef = useRef('');
    const userFilterRef = useRef<HTMLDivElement | null>(null);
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
    const [mailSubjectDraft, setMailSubjectDraft] = useState('');
    const [mailEmailDraft, setMailEmailDraft] = useState('');
    const [mailDateRangeDraft, setMailDateRangeDraft] = useState<Date[]>([]);
    const [mailSubject, setMailSubject] = useState('');
    const [mailEmail, setMailEmail] = useState('');
    const [mailStartDate, setMailStartDate] = useState('');
    const [mailEndDate, setMailEndDate] = useState('');
    const [mailFilterError, setMailFilterError] = useState('');
    const [isMailFilterOpen, setIsMailFilterOpen] = useState(false);
    const [pageSize, setPageSize] = useState(MAIL_PAGE_SIZE_OPTIONS[1].value);
    const [mailPage, setMailPage] = useState(1);
    const [mailTotal, setMailTotal] = useState(0);
    const [openEmail, setOpenEmail] = useState<AiRuleMailPreview | null>(null);
    const [groupListVersion, setGroupListVersion] = useState(0);
    const [mailListVersion, setMailListVersion] = useState(0);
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

    groupQueryRef.current = groupQuery;
    userQueryRef.current = userQuery;
    mailQueryRef.current = mailQuery;

    const hasUserFilters = !!userGroupName || userMinViolations !== undefined || userMaxViolations !== undefined;
    const hasMailFilters = !!mailSubject || !!mailEmail || !!mailStartDate || !!mailEndDate;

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
        if (!isUserFilterOpen) return;
        const onPointerDown = (event: MouseEvent) => {
            const target = event.target as Node | null;
            if (!target || !userFilterRef.current?.contains(target)) {
                setIsUserFilterOpen(false);
            }
        };
        document.addEventListener('mousedown', onPointerDown);
        return () => document.removeEventListener('mousedown', onPointerDown);
    }, [isUserFilterOpen]);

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
        if (view !== 'users') {
            setIsUserFilterOpen(false);
            setIsMailFilterOpen(false);
        }
    }, [view]);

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
        if (userFilterError) return;
        let cancelled = false;
        const loadUsers = async () => {
            setUsersLoading(true);
            setUsersError('');
            try {
                const exactViolations = userMinViolations !== undefined
                    && userMaxViolations !== undefined
                    && userMinViolations === userMaxViolations
                    ? userMinViolations
                    : undefined;
                const response = await adminGetAiRuleUsers({
                    search: userQuery || undefined,
                    groupName: userGroupName || undefined,
                    ...(exactViolations !== undefined
                        ? { violations: exactViolations }
                        : {
                            ...(userMinViolations !== undefined ? { minViolations: userMinViolations } : {}),
                            ...(userMaxViolations !== undefined ? { maxViolations: userMaxViolations } : {}),
                        }),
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
    }, [view, userQuery, userGroupName, userMinViolations, userMaxViolations, userFilterError, userPage, groupListVersion]);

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
                        subject: mailSubject || undefined,
                        email: mailEmail || undefined,
                        startDate: mailStartDate || undefined,
                        endDate: mailEndDate || undefined,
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
    }, [view, selectedId, mailQuery, mailSubject, mailEmail, mailStartDate, mailEndDate, mailPage, pageSizeNum, mailListVersion]);

    useEffect(() => {
        if (!isDesktop && selectedId) setIsUserListOpen(false);
        if (isDesktop) setIsUserListOpen(true);
    }, [isDesktop, selectedId]);

    const clearMailFiltersState = () => {
        setMailSubjectDraft('');
        setMailEmailDraft('');
        setMailDateRangeDraft([]);
        setMailSubject('');
        setMailEmail('');
        setMailStartDate('');
        setMailEndDate('');
        setMailFilterError('');
        setIsMailFilterOpen(false);
    };

    const resetMailSearchState = () => {
        setMailSearch('');
        setMailQuery('');
        setMailPage(1);
        clearMailFiltersState();
        setEmails([]);
        setMailTotal(0);
        setEmailError('');
        setRuleConfigured(true);
        setRuleMessage('');
    };

    const selectGroup = (group: RuleGroup) => {
        if (group.id !== selectedGroupId) {
            setSelectedGroupId(group.id);
            setDetailGroup(group);
            resetMailSearchState();
        }
        if (!isDesktop) setIsUserListOpen(false);
    };

    const selectUser = (user: ViolationUser) => {
        if (user.id !== selectedUserId) {
            setSelectedUserId(user.id);
            setDetailUser(user);
            resetMailSearchState();
        }
        if (!isDesktop) setIsUserListOpen(false);
    };

    const changeView = (next: ViolationView) => {
        if (next === view) return;
        setView(next);
        resetMailSearchState();
    };

    const syncUserFilterDraft = () => {
        setUserGroupNameDraft(userGroupName);
        setUserMinViolationsDraft(userMinViolations === undefined ? '' : String(userMinViolations));
        setUserMaxViolationsDraft(userMaxViolations === undefined ? '' : String(userMaxViolations));
        setUserFilterError('');
    };

    const toggleUserFilter = () => {
        if (isUserFilterOpen) {
            setIsUserFilterOpen(false);
            return;
        }
        syncUserFilterDraft();
        setIsUserFilterOpen(true);
    };

    const resetUserFilters = () => {
        setUserGroupNameDraft('');
        setUserMinViolationsDraft('');
        setUserMaxViolationsDraft('');
        setUserGroupName('');
        setUserMinViolations(undefined);
        setUserMaxViolations(undefined);
        setUserFilterError('');
        setUserPage(1);
        setIsUserFilterOpen(false);
    };

    const applyUserFilters = () => {
        const nextGroup = userGroupNameDraft.trim();
        const minRaw = userMinViolationsDraft.trim();
        const maxRaw = userMaxViolationsDraft.trim();

        if ((minRaw && !/^\d+$/.test(minRaw)) || (maxRaw && !/^\d+$/.test(maxRaw))) {
            setUserFilterError('Violation counts must be whole numbers.');
            return;
        }

        const nextMin = parseOptionalCount(minRaw);
        const nextMax = parseOptionalCount(maxRaw);

        if (nextMin !== undefined && nextMax !== undefined && nextMin > nextMax) {
            setUserFilterError('Minimum violations cannot be greater than maximum.');
            return;
        }

        setUserFilterError('');
        setUserGroupName(nextGroup);
        setUserMinViolations(nextMin);
        setUserMaxViolations(nextMax);
        setUserPage(1);
        setIsUserFilterOpen(false);
    };

    const syncMailFilterDraft = () => {
        setMailSubjectDraft(mailSubject);
        setMailEmailDraft(mailEmail);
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
        const nextSubject = mailSubjectDraft.trim();
        const nextEmail = mailEmailDraft.trim();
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
        setMailSubject(nextSubject);
        setMailEmail(nextEmail);
        setMailStartDate(nextStart);
        setMailEndDate(nextEnd);
        setMailPage(1);
        setIsMailFilterOpen(false);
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
        : mailQuery || hasMailFilters
            ? 'No emails match this search.'
            : view === 'groups'
                ? 'No emails in this group have broken the rule yet.'
                : 'No emails from this user have broken the rule yet.';

    return (
        <div className={`admin-outside-mail ${isDetailOpen ? 'admin-outside-mail--detail' : ''}`}>
            <aside className="admin-outside-mail__users">
                <div className={`admin-outside-mail__user-search${view === 'users' ? ' admin-outside-mail__user-search--filter' : ''}`} ref={userFilterRef}>
                    <img src={searchIcon} alt="" />
                    <input
                        type="search"
                        className="form-control"
                        placeholder={view === 'groups' ? 'Search groups' : 'Search users'}
                        value={view === 'groups' ? groupSearch : userSearch}
                        onChange={(event) => (view === 'groups' ? setGroupSearch(event.target.value) : setUserSearch(event.target.value))}
                    />
                    {view === 'users' && (
                        <>
                            <button
                                type="button"
                                className={`btn btnic btn-grey dropdown-toggle t-filter-btn hover-link admin-rule-user-filter-btn${isUserFilterOpen || hasUserFilters ? ' active' : ''}`}
                                onClick={toggleUserFilter}
                                aria-expanded={isUserFilterOpen}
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
                            <div className={`dropdown-menu more-list admin-rule-user-filter-menu${isUserFilterOpen ? ' show' : ''}`}>
                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        applyUserFilters();
                                    }}
                                >
                                    <div className="filter-body">
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="ai-rule-user-group-filter">Group</label>
                                            <div className="input-control">
                                                <input
                                                    id="ai-rule-user-group-filter"
                                                    type="search"
                                                    className="form-control"
                                                    placeholder="Filter by group name"
                                                    value={userGroupNameDraft}
                                                    onChange={(event) => setUserGroupNameDraft(event.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group form-row">
                                            <label className="control-label" htmlFor="ai-rule-user-min-violations">Min violations</label>
                                            <div className="input-control">
                                                <input
                                                    id="ai-rule-user-min-violations"
                                                    type="number"
                                                    className="form-control"
                                                    min={0}
                                                    step={1}
                                                    inputMode="numeric"
                                                    placeholder="At least"
                                                    value={userMinViolationsDraft}
                                                    onChange={(event) => setUserMinViolationsDraft(event.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group form-row">   
                                            <label className="control-label" htmlFor="ai-rule-user-max-violations">Max violations</label>
                                            <div className="input-control">
                                                <input
                                                    id="ai-rule-user-max-violations"
                                                    type="number"
                                                    className="form-control"
                                                    min={0}
                                                    step={1}
                                                    inputMode="numeric"
                                                    placeholder="At most"
                                                    value={userMaxViolationsDraft}
                                                    onChange={(event) => setUserMaxViolationsDraft(event.target.value)}
                                                />
                                            </div>
                                        </div>
                                        {userFilterError && (
                                            <p className="admin-rule-user-filter-error">{userFilterError}</p>
                                        )}
                                    </div>
                                    <div className="filter-footer">
                                        <button type="button" className="btn-new" onClick={resetUserFilters}>Reset</button>
                                        <button type="submit" className="btn-new btn-new-bg">Search</button>
                                    </div>
                                </form>
                            </div>
                        </>
                    )}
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
                        <p className="admin-outside-mail__empty">
                            {hasUserFilters || userQuery ? 'No users match these filters' : 'No users with violations'}
                        </p>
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
                                        {user.groupName ? ` · ${user.groupName}` : ''}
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
                                <div
                                    className={`admin-outside-mail__email-search${view === 'users' ? ' admin-outside-mail__email-search--filter' : ''}`}
                                    ref={mailFilterRef}
                                >
                                    <img src={searchIcon} alt="" />
                                    <input
                                        type="search"
                                        className="form-control"
                                        placeholder="Search emails"
                                        value={mailSearch}
                                        onChange={(event) => setMailSearch(event.target.value)}
                                    />
                                    {view === 'users' && (
                                        <>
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
                                                            <label className="control-label" htmlFor="ai-rule-mail-subject-filter">Subject</label>
                                                            <div className="input-control">
                                                                <input
                                                                    id="ai-rule-mail-subject-filter"
                                                                    type="search"
                                                                    className="form-control"
                                                                    placeholder="Filter by subject"
                                                                    value={mailSubjectDraft}
                                                                    onChange={(event) => setMailSubjectDraft(event.target.value)}
                                                                />
                                                            </div>
                                                        </div>
                                                        <div className="form-group form-row">
                                                            <label className="control-label" htmlFor="ai-rule-mail-email-filter">Email</label>
                                                            <div className="input-control">
                                                                <input
                                                                    id="ai-rule-mail-email-filter"
                                                                    type="search"
                                                                    className="form-control"
                                                                    placeholder="Sender or receiver"
                                                                    value={mailEmailDraft}
                                                                    onChange={(event) => setMailEmailDraft(event.target.value)}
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
                                        </>
                                    )}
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
