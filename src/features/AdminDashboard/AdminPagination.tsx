import InteractiveIcon from '@components/ui/InteractiveIcon';
import arrowUp02Icon from '@images/arrow-up-02-icon.svg';
import arrowUp02IconHover from '@images/arrow-up-02-icon-hover.svg';
import chevronLeftIconBig from '@images/chevron-left-icon-big.svg';
import chevronLeftIconBigHover from '@images/chevron-left-icon-big-hover.svg';
import chevronRightIconBig from '@images/chevron-right-icon-big.svg';
import chevronRightIconBigHover from '@images/chevron-right-icon-big-hover.svg';
import { useMemo, useState } from 'react';


export interface AdminPaginationProps {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    loading: boolean;
    onPage: (page: number) => void;
    ariaLabel: string;
}

const rangeLabel = (page: number, limit: number, total: number): string => {
    const start = total === 0 ? 0 : (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);
    return `Showing ${start} to ${end} of ${total} entries`;
};

const getVisiblePages = (current: number, totalPages: number): Array<number | 'ellipsis'> => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
    if (current <= 4) return [1, 2, 3, 4, 'ellipsis', totalPages];
    if (current >= totalPages - 3) {
        return [1, 'ellipsis', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', totalPages];
};

/** Shared pagination row: page count, previous / next, page numbers and "go to page". */
const AdminPagination = ({ page, limit, total, totalPages, loading, onPage, ariaLabel }: AdminPaginationProps) => {
    const [goToPage, setGoToPage] = useState('');
    const visiblePages = useMemo(() => getVisiblePages(page, totalPages), [page, totalPages]);
    const goToPageNum = parseInt(goToPage, 10);
    const canGoToPage = Number.isInteger(goToPageNum) && goToPageNum >= 1 && goToPageNum <= totalPages && goToPageNum !== page && total > 0 && !loading;
    const handleGoToPage = () => {
        if (!canGoToPage) return;
        onPage(goToPageNum);
        setGoToPage('');
    };

    return (
        <div className="admin-pagination">
            <div className="admin-pagination-summary" aria-live="polite">
                {rangeLabel(page, limit, total)}
            </div>
            <div className="admin-pagination-controls" aria-label={ariaLabel}>
                <button
                    type="button"
                    className="admin-pagination-arrow"
                    disabled={page <= 1 || loading}
                    onClick={() => onPage(Math.max(1, page - 1))}
                    aria-label="Previous page"
                >
                    <InteractiveIcon
                        defaultIcon={chevronLeftIconBig}
                        hoverIcon={chevronLeftIconBigHover}
                        activeIcon=""
                        isActive={false}
                        alt=""
                        className="interactive-icon hover-image admin-icon"
                        renderAs="img"
                        tooltip="Previous"
                    />
                </button>
                {visiblePages.map((item, index) => (
                    item === 'ellipsis' ? (
                        <span key={`ellipsis-${index}`} className="admin-pagination-ellipsis">…</span>
                    ) : (
                        <button
                            key={item}
                            type="button"
                            className={`admin-pagination-page${page === item ? ' is-active' : ''}`}
                            disabled={loading}
                            onClick={() => onPage(item)}
                            aria-label={`Page ${item}`}
                            aria-current={page === item ? 'page' : undefined}
                        >
                            {item}
                        </button>
                    )
                ))}
                <button
                    type="button"
                    className="admin-pagination-arrow"
                    disabled={page >= totalPages || total === 0 || loading}
                    onClick={() => onPage(Math.min(totalPages, page + 1))}
                    aria-label="Next page"
                >
                    <InteractiveIcon
                        defaultIcon={chevronRightIconBig}
                        hoverIcon={chevronRightIconBigHover}
                        activeIcon=""
                        isActive={false}
                        alt=""
                        className="interactive-icon hover-image admin-icon"
                        renderAs="img"
                        tooltip="Next"
                    />
                </button>
            </div>
            <div className="admin-pagination-goto">
                <input
                    // text (not number) so the caret can be placed with setSelectionRange
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    className="admin-pagination-goto-input"
                    placeholder={String(page)}
                    value={goToPage}
                    onFocus={(event) => {
                        // The page number is only a placeholder, so the caret would sit
                        // before it. Fill it in as the value and put the caret after it.
                        const input = event.currentTarget;
                        const next = goToPage || String(page);
                        if (!goToPage) setGoToPage(next);
                        requestAnimationFrame(() => input.setSelectionRange(next.length, next.length));
                    }}
                    onBlur={() => {
                        // Back to the placeholder if the user left the current page untouched.
                        if (goToPage === String(page)) setGoToPage('');
                    }}
                    onChange={(event) => setGoToPage(event.target.value.replace(/\D/g, ''))}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                            event.preventDefault();
                            handleGoToPage();
                        }
                    }}
                    aria-label={`Go to page (1-${totalPages})`}
                />
                <button
                    type="button"
                    className="admin-pagination-goto-btn hover-link btn icon-hover-effect"
                    onClick={handleGoToPage}
                    disabled={!canGoToPage}
                    aria-label="Go to page"
                >
                    <InteractiveIcon
                        defaultIcon={arrowUp02Icon}
                        hoverIcon={arrowUp02IconHover}
                        activeIcon=""
                        isActive={false}
                        alt=""
                        className="interactive-icon hover-image admin-icon"
                        renderAs="img"
                    />
                </button>
            </div>
        </div>
    );
};

export default AdminPagination;