import AppLoader from '@components/layout/AppLoader';
import BaseModal from '@components/ui/BaseModal';
import { useAdmin } from '@context/AdminDataContext';
import LoadingButton from '@components/ui/form/LoadingButton';
import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import { showError, showSuccess } from '@components/ui/toast/toastNotification';
import AdminPagination from '@features/AdminDashboard/AdminPagination';
import closeIcon from '@images/close-icon.svg';
import closeIconHover from '@images/close-icon-hover.svg';
import searchIcon from '@images/search-icon.svg';
import {
    adminApproveRuleForwarding,
    adminGetRuleForwardingRequests,
    adminRejectRuleForwarding,
    type ForwardApprovalCounts,
    type ForwardApprovalRequestItem,
    type ForwardRequestFilterStatus,
} from '@services/adminService/forwardApprovalService';
import { formatDate, TimeFormat } from '@utils/dateUtil';
import { formatForwardStatusLabel } from '@utils/ruleForwardUtil';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SimpleBar from 'simplebar-react';
import '@styles/admin-forward-approvals.css';

const PAGE_SIZE_OPTIONS: SingleOption[] = [
    { label: '10', value: '10' },
    { label: '25', value: '25' },
    { label: '50', value: '50' },
    { label: '100', value: '100' },
];
const PAGE_SIZES = PAGE_SIZE_OPTIONS.map((opt) => Number(opt.value));
const DEFAULT_LIMIT = 25;
const SEARCH_DELAY_MS = 300;
const COLUMN_COUNT = 7;

const EMPTY_COUNTS: ForwardApprovalCounts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
};

const TABS: Array<{ key: ForwardRequestFilterStatus; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
];

const readStatusTab = (value: string | null): ForwardRequestFilterStatus =>
    value === 'pending' || value === 'approved' || value === 'rejected' || value === 'all'
        ? value
        : 'pending';

const readPositiveInt = (value: string | null, fallback: number): number => {
    const num = Number(value);
    return Number.isInteger(num) && num > 0 ? num : fallback;
};

const apiErrorMessage = (response: any, fallback: string): string =>
    response?.data?.error
    || response?.data?.message
    || response?.message
    || response?.error
    || fallback;

const formatRequestDate = (value: string | null): string => {
    if (!value) return '–';
    return String(formatDate(value, TimeFormat.DD_MM_YYYY) || '–');
};

const AdminForwardApprovals = () => {
    const { isOrgPanel } = useAdmin();
    const [searchParams, setSearchParams] = useSearchParams();

    const statusTab = readStatusTab(searchParams.get('status'));
    const query = (searchParams.get('search') ?? '').trim();
    const page = readPositiveInt(searchParams.get('page'), 1);
    const limitParam = readPositiveInt(searchParams.get('limit'), DEFAULT_LIMIT);
    const limit = PAGE_SIZES.includes(limitParam) ? limitParam : DEFAULT_LIMIT;

    const [searchText, setSearchText] = useState(query);
    const [requests, setRequests] = useState<ForwardApprovalRequestItem[]>([]);
    const [counts, setCounts] = useState<ForwardApprovalCounts>(EMPTY_COUNTS);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(true);
    const [busyKey, setBusyKey] = useState<string | null>(null);
    const [version, setVersion] = useState(0);

    const [rejectTarget, setRejectTarget] = useState<ForwardApprovalRequestItem | null>(null);
    const [rejectReason, setRejectReason] = useState('');

    const updateParams = useCallback((changes: Record<string, string | number | undefined>) => {
        setSearchParams((current) => {
            const next = new URLSearchParams(current);
            if (!('page' in changes)) next.delete('page');
            Object.entries(changes).forEach(([key, value]) => {
                if (value === undefined || value === '' || (key === 'page' && value === 1)) {
                    next.delete(key);
                } else {
                    next.set(key, String(value));
                }
            });
            return next;
        }, { replace: true });
    }, [setSearchParams]);

    useEffect(() => {
        setSearchText(query);
    }, [query]);

    useEffect(() => {
        const handle = setTimeout(() => {
            const trimmed = searchText.trim();
            if (trimmed !== query) {
                updateParams({ search: trimmed });
            }
        }, SEARCH_DELAY_MS);
        return () => clearTimeout(handle);
    }, [searchText, query, updateParams]);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            const response = await adminGetRuleForwardingRequests({
                status: statusTab,
                search: query,
                page,
                limit,
            });
            if (cancelled) return;
            setLoading(false);

            if (response?.statusCode !== 200) {
                showError(apiErrorMessage(response, 'Failed to load forwarding requests'));
                setRequests([]);
                setCounts(EMPTY_COUNTS);
                setTotal(0);
                setTotalPages(0);
                return;
            }

            const payload = response.data || {};
            setRequests(Array.isArray(payload.requests) ? payload.requests : []);
            setCounts(payload.counts || EMPTY_COUNTS);
            setTotal(Number(payload.pagination?.total ?? 0));
            setTotalPages(Number(payload.pagination?.totalPages ?? 0));
        };

        void load();
        return () => {
            cancelled = true;
        };
    }, [statusTab, query, page, limit, version]);

    const itemKey = (item: ForwardApprovalRequestItem) => `${item.ruleId}:${item.forwardEmail}`;

    const handleApprove = async (item: ForwardApprovalRequestItem) => {
        const key = itemKey(item);
        setBusyKey(key);
        const response = await adminApproveRuleForwarding(item.ruleId, item.forwardEmail);
        setBusyKey(null);

        if (response?.statusCode !== 200) {
            showError(apiErrorMessage(response, 'Failed to approve forwarding address'));
            return;
        }
        showSuccess(`Approved forwarding to ${item.forwardEmail}`);
        setVersion((v) => v + 1);
    };

    const openRejectModal = (item: ForwardApprovalRequestItem) => {
        setRejectTarget(item);
        setRejectReason('');
    };

    const closeRejectModal = () => {
        if (busyKey) return;
        setRejectTarget(null);
        setRejectReason('');
    };

    const handleRejectConfirm = async () => {
        if (!rejectTarget) return;
        const key = itemKey(rejectTarget);
        setBusyKey(key);
        const response = await adminRejectRuleForwarding(
            rejectTarget.ruleId,
            rejectTarget.forwardEmail,
            rejectReason.trim(),
        );
        setBusyKey(null);

        if (response?.statusCode !== 200) {
            showError(apiErrorMessage(response, 'Failed to reject forwarding address'));
            return;
        }

        showSuccess(`Rejected forwarding to ${rejectTarget.forwardEmail}`);
        setRejectTarget(null);
        setRejectReason('');
        setVersion((v) => v + 1);
    };

    const renderBody = () => {
        if (loading) {
            // Org admin panel: full-window loader instead of skeleton rows.
            if (isOrgPanel) return <AppLoader portal />;
            return Array.from({ length: Math.min(limit, 5) }, (_, index) => (
                <tr key={`skeleton-${index}`} className="admin-forward-skeleton-row" aria-hidden="true">
                    {Array.from({ length: COLUMN_COUNT }, (__, cell) => (
                        <td key={cell}><span className="admin-forward-skeleton" /></td>
                    ))}
                </tr>
            ));
        }

        if (requests.length === 0) {
            const emptyLabel = query
                ? 'No forwarding requests match your search.'
                : statusTab === 'pending'
                    ? 'No pending forwarding permission requests.'
                    : 'No forwarding permission requests found.';
            return (
                <tr>
                    <td colSpan={COLUMN_COUNT} className="admin-table-status">
                        <div className="admin-forward-empty">
                            <p>{emptyLabel}</p>
                            {query && (
                                <button
                                    type="button"
                                    className="btn-new"
                                    onClick={() => {
                                        setSearchText('');
                                        updateParams({ search: '' });
                                    }}
                                >
                                    Clear Search
                                </button>
                            )}
                        </div>
                    </td>
                </tr>
            );
        }

        return requests.map((item, idx) => {
            const rowNumber = (page - 1) * limit + idx + 1;
            const key = itemKey(item);
            const isBusy = busyKey === key;

            return (
                <tr key={key}>
                    <td className="admin-table-no">{rowNumber}</td>
                    <td>
                        <div className="admin-forward-user">
                            <span className="admin-forward-user__name" title={item.user.username || item.user.email}>
                                {item.user.username || item.user.email || '–'}
                            </span>
                            {item.user.email && (
                                <span className="admin-forward-user__email" title={item.user.email}>
                                    {item.user.email}
                                </span>
                            )}
                        </div>
                    </td>
                    <td>
                        <div className="admin-forward-rule">
                            <span className="admin-forward-rule__name" title={item.ruleName}>
                                {item.ruleName || 'Untitled rule'}
                            </span>
                            {!item.ruleIsActive && (
                                <span className="admin-forward-muted">Inactive</span>
                            )}
                        </div>
                    </td>
                    <td>
                        <span className="admin-forward-target" title={item.forwardEmail}>
                            {item.forwardEmail}
                        </span>
                    </td>
                    <td>
                        <div className="admin-forward-status-cell">
                            <span className={`admin-forward-badge admin-forward-badge--${item.status}`}>
                                {formatForwardStatusLabel(item.status)}
                            </span>
                            {item.status === 'rejected' && item.rejectionReason && (
                                <span className="admin-forward-reason" title={item.rejectionReason}>
                                    {item.rejectionReason}
                                </span>
                            )}
                        </div>
                    </td>
                    <td>
                        <span className="admin-forward-date">{formatRequestDate(item.requestedAt)}</span>
                    </td>
                    <td className="admin-forward-actions-cell">
                        <div className="admin-forward-actions">
                            {item.status !== 'approved' && (
                                <LoadingButton
                                    className="admin-forward-btn"
                                    loading={isBusy}
                                    onClick={() => handleApprove(item)}
                                >
                                    Approve
                                </LoadingButton>
                            )}
                            {item.status !== 'rejected' && (
                                <button
                                    type="button"
                                    className="btn-new admin-forward-btn admin-forward-btn--reject"
                                    disabled={isBusy}
                                    onClick={() => openRejectModal(item)}
                                >
                                    Reject
                                </button>
                            )}
                        </div>
                    </td>
                </tr>
            );
        });
    };

    return (
        <div className="admin-page admin-forward-page">
            <section className="admin-page-panel">
                <div className="admin-toolbar">
                    <div className="admin-toolbar-start">
                        <div className="admin-tabs" role="tablist" aria-label="Forwarding request status">
                            {TABS.map((tab) => {
                                const count = tab.key === 'all' ? counts.total : counts[tab.key];
                                const active = statusTab === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        className={`admin-tab${active ? ' active' : ''}`}
                                        onClick={() => updateParams({ status: tab.key })}
                                    >
                                        <span>{tab.label}</span>
                                        <span className="admin-forward-tab-count">({count})</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="admin-search">
                            <img src={searchIcon} alt="" />
                            <input
                                type="search"
                                className="form-control admin-input"
                                placeholder="Search user, rule, or target email"
                                value={searchText}
                                onChange={(event) => setSearchText(event.target.value)}
                            />
                        </div>
                    </div>

                    <div className="admin-toolbar-end">
                        <div className="admin-page-size-wrap">
                            <span className="admin-page-size-label">Rows:</span>
                            <div className="admin-page-size">
                                <Select2Wrapper
                                    value={String(limit)}
                                    onChange={(value) => {
                                        if (!value || Number(value) === limit) return;
                                        updateParams({ limit: Number(value) === DEFAULT_LIMIT ? '' : value });
                                    }}
                                    options={PAGE_SIZE_OPTIONS}
                                    placeholder={String(DEFAULT_LIMIT)}
                                    isMulti={false}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <SimpleBar className="admin-table-scroll" autoHide={false}>
                    <table className="admin-table admin-forward-table">
                        <colgroup>
                            <col className="admin-forward-col-no" />
                            <col className="admin-forward-col-user" />
                            <col className="admin-forward-col-rule" />
                            <col className="admin-forward-col-target" />
                            <col className="admin-forward-col-status" />
                            <col className="admin-forward-col-date" />
                            <col className="admin-forward-col-actions" />
                        </colgroup>
                        <thead>
                            <tr>
                                <th><span className="admin-table-head-label">No.</span></th>
                                <th><span className="admin-table-head-label">User</span></th>
                                <th><span className="admin-table-head-label">Rule</span></th>
                                <th><span className="admin-table-head-label">Forward To</span></th>
                                <th><span className="admin-table-head-label">Status</span></th>
                                <th><span className="admin-table-head-label">Requested</span></th>
                                <th><span className="admin-table-head-label">Actions</span></th>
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
                    ariaLabel="Forwarding requests pagination"
                />
            </section>

            {rejectTarget && (
                <BaseModal
                    isOpen={true}
                    onClose={closeRejectModal}
                    zIndex={1060}
                    showBackdrop={true}
                    closeOnBackdrop={!busyKey}
                    closeOnEsc={!busyKey}
                    width="min(100vw, 440px)"
                >
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h2 className="modal-title">Reject Forwarding Request</h2>
                                <button
                                    type="button"
                                    className="btn-close hover-link btn icon-hover-effect"
                                    onClick={closeRejectModal}
                                >
                                    <InteractiveIcon
                                        defaultIcon={closeIcon}
                                        hoverIcon={closeIconHover}
                                        activeIcon=""
                                        isActive={false}
                                        alt=""
                                        className="interactive-icon hover-image"
                                        renderAs="img"
                                        tooltip="Close"
                                    />
                                </button>
                            </div>
                            <div className="modal-body admin-forward-reject-body">
                                <p className="admin-forward-reject-desc">
                                    Reject forwarding from <strong>{rejectTarget.user.email || rejectTarget.user.username}</strong> to{' '}
                                    <strong>{rejectTarget.forwardEmail}</strong> for rule <strong>{rejectTarget.ruleName}</strong>?
                                </p>
                                <div className="form-group mb-0">
                                    <label className="control-label mb-1" htmlFor="reject-forward-reason">
                                        Reason (optional)
                                    </label>
                                    <textarea
                                        id="reject-forward-reason"
                                        className="form-control admin-forward-reject-input"
                                        rows={3}
                                        maxLength={500}
                                        placeholder="Optional reason shown to the user"
                                        value={rejectReason}
                                        onChange={(event) => setRejectReason(event.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="compose-btn-box d-flex align-items-center justify-content-end gap-2 p-3 pt-2">
                                <button
                                    type="button"
                                    className="btn-new"
                                    disabled={Boolean(busyKey)}
                                    onClick={closeRejectModal}
                                >
                                    Cancel
                                </button>
                                <LoadingButton
                                    primary={false}
                                    className="admin-forward-btn--reject"
                                    loading={Boolean(busyKey)}
                                    onClick={handleRejectConfirm}
                                >
                                    Reject
                                </LoadingButton>
                            </div>
                        </div>
                    </div>
                </BaseModal>
            )}
        </div>
    );
};

export default AdminForwardApprovals;
