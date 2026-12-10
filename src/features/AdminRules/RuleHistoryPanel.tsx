import HistoryTimeline, { normalizeHistoryItem, type HistoryItem } from '@components/ui/history/HistoryTimeline';
import { adminGetRuleHistory } from '@services/adminService/adminRuleService';
import { useEffect, useState } from 'react';
import { apiErrorMessage, isSuccess } from './ruleModel';

interface RuleHistoryPanelProps {
    ruleId: string;
    /** Change it to load the history again (e.g. after a save). */
    version?: number;
}

const PAGE_SIZE = 50;

/** Rule history, shown inside the Edit Rule form. */
const RuleHistoryPanel = ({ ruleId, version = 0 }: RuleHistoryPanelProps) => {
    const [items, setItems] = useState<HistoryItem[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // A new rule or a save starts again from the first page.
    useEffect(() => {
        setItems([]);
        setPage(1);
    }, [ruleId, version]);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            setError('');
            const response = await adminGetRuleHistory(ruleId, { page, limit: PAGE_SIZE });
            if (cancelled) return;
            if (!isSuccess(response)) {
                setError(apiErrorMessage(response, 'History could not be loaded.'));
                setLoading(false);
                return;
            }
            const raw = Array.isArray(response?.data?.items) ? response.data.items : [];
            const next = raw.map(normalizeHistoryItem);
            setItems((current) => (page === 1 ? next : [...current, ...next]));
            setTotalPages(Math.max(1, Number(response?.data?.totalPages) || 1));
            setLoading(false);
        };
        load();
        return () => {
            cancelled = true;
        };
    }, [ruleId, page, version]);

    return (
        <HistoryTimeline
            items={items}
            loading={loading}
            error={error}
            hasMore={page < totalPages}
            onLoadMore={() => setPage((current) => current + 1)}
        />
    );
};

export default RuleHistoryPanel;
