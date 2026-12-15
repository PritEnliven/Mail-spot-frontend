import BaseModal from '@components/ui/BaseModal';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import AiRuleMailDialog, { type AiRuleMailPreview } from '@features/AdminAiRuleMail/AiRuleMailDialog';
import chevronLeftIconBig from '@images/chevron-left-icon-big.svg';
import chevronRightIconBig from '@images/chevron-right-icon-big.svg';
import closeIcon from '@images/close-icon.svg';
import closeIconHover from '@images/close-icon-hover.svg';
import searchIcon from '@images/search-icon.svg';
import viewIcon from '@images/view-icon.svg';
import viewIconHover from '@images/view-icon-hover.svg';
import { adminGetRuleViolations } from '@services/adminService/adminRuleService';
import { useEffect, useState } from 'react';
import { apiErrorMessage, displayDay, isSuccess } from './ruleModel';

interface RuleViolationsModalProps {
    ruleId: string;
    ruleName: string;
    onClose: () => void;
}

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 300;

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

const normalizeViolation = (raw: any, index: number): AiRuleMailPreview => {
    const senderEmail = text(raw?.sender?.email);
    const senderName = text(raw?.sender?.name);
    return {
        id: text(raw?.id) || `rule-violation-${index}`,
        from: text(raw?.from) || (senderName && senderEmail ? `${senderName} <${senderEmail}>` : senderEmail || senderName),
        to: text(raw?.to),
        cc: '',
        bcc: '',
        subject: text(raw?.subject),
        reason: text(raw?.reason),
        date: text(raw?.date) || null,
        body: '',
        bodyText: text(raw?.bodyText),
        userId: '',
    };
};

const RuleViolationsModal = ({ ruleId, ruleName, onClose }: RuleViolationsModalProps) => {
    const [emails, setEmails] = useState<AiRuleMailPreview[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [openEmail, setOpenEmail] = useState<AiRuleMailPreview | null>(null);

    useEffect(() => {                     
        const handle = setTimeout(() => {
            const next = search.trim();
            if (next === query) return;
            setPage(1);
            setQuery(next);
        }, SEARCH_DELAY_MS);
        return () => clearTimeout(handle);
    }, [search, query]);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            setError('');
            const response = await adminGetRuleViolations(ruleId, { page, limit: PAGE_SIZE, search: query || undefined });
            if (cancelled) return;
            if (!isSuccess(response)) {
                setEmails([]);
                setTotal(0);
                setError(apiErrorMessage(response, 'Flagged emails could not be loaded.'));
            } else {
                const rows = Array.isArray(response?.data?.emails) ? response.data.emails : [];
                setEmails(rows.map(normalizeViolation));
                setTotal(Number(response?.data?.total ?? rows.length) || 0);
            }
            setLoading(false);
        };
        load();
        return () => {
            cancelled = true;  
        };
    }, [ruleId, page, query]);

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE) || 1);
    const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const end = Math.min(page * PAGE_SIZE, total);

    return (
        <>
            <BaseModal
                isOpen
                onClose={onClose}
                zIndex={1060}
                closeOnBackdrop
                closeOnEsc={!openEmail}
                showBackdrop
                width="min(100vw, 960px)"
                maxWidth="95vw"
            >
                <div className="admin-group-rule-modal admin-rule-violations-modal">
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Flagged emails · {ruleName}</h5>
                                <button type="button" className="btn-close hover-link btn icon-hover-effect" onClick={onClose} aria-label="Close">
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
                            <div className="modal-body">
                                <div className="search-bar admin-outside-mail__email-search admin-rule-violations-modal__search">
                                    <img src={searchIcon} alt="" />
                                    <input
                                        type="search"
                                        className="form-control"
                                        placeholder="Search emails"
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                    />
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
                                            {loading ? (
                                                <tr><td colSpan={6} className="admin-outside-table__status">Loading emails…</td></tr>
                                            ) : error ? (
                                                <tr><td colSpan={6} className="admin-outside-table__status">{error}</td></tr>
                                            ) : emails.length === 0 ? (
                                                <tr>
                                                    <td colSpan={6} className="admin-outside-table__status">
                                                        {query ? 'No emails match this search.' : 'This rule has not flagged any emails yet.'}
                                                    </td>
                                                </tr>
                                            ) : emails.map((email) => (
                                                <tr key={email.id}>
                                                    <td title={email.from}>{email.from || '—'}</td>
                                                    <td title={email.to}>{email.to || '—'}</td>
                                                    <td className="subject" title={email.subject}>{email.subject || '—'}</td>
                                                    <td title={email.reason}>{email.reason || '—'}</td>
                                                    <td className="date">{displayDay(email.date || '') || '—'}</td>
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
                                <div className="d-flex align-items-center justify-content-end pt-3">
                                    <div className="pagination-box d-flex align-items-center">
                                        <div className="d-flex align-items-center pagination-btn-box">
                                            <button type="button" className="btn hover-link icon-hover-effect" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                                                <img className="hover-image" src={chevronLeftIconBig} alt="Previous" />
                                            </button>
                                            <button type="button" className="btn hover-link icon-hover-effect" disabled={page >= totalPages || total === 0 || loading} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                                                <img className="hover-image" src={chevronRightIconBig} alt="Next" />
                                            </button>
                                        </div>
                                        <span className="email-count">{`${start}–${end} of ${total}`}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </BaseModal>
            {openEmail && <AiRuleMailDialog userId="" email={openEmail} onClose={() => setOpenEmail(null)} />}
        </>
    );
};

export default RuleViolationsModal;
