// import { useLayoutEffect, useRef, useState } from 'react';
// import '@styles/history-timeline.css';

// /**
//  * Change history timeline. Every feature's history endpoint returns the same
//  * item shape, so a screen only needs to fetch its own URL and pass the items here.
//  */

// export type HistoryValue = string | string[] | null;

// export interface HistoryChange {
//     field: string;
//     label: string;
//     from: HistoryValue;
//     to: HistoryValue;
//     added?: string[];
//     removed?: string[];
// }

// export interface HistoryItem {
//     id: string;
//     action: string;
//     status?: string;
//     actor: { id?: string; name?: string; email?: string } | null;
//     changes: HistoryChange[];
//     messages: string[];
//     createdAt: string;
// }

// export interface HistoryTimelineProps {
//     items: HistoryItem[];
//     loading: boolean;
//     /** Called for "Load more"; omit or pass hasMore=false to hide the button. */
//     onLoadMore?: () => void;
//     hasMore?: boolean;
//     error?: string;
//     title?: string;
// }

// const EMPTY = '. . .';

// /** Fields whose values are long text: clamp to 2 lines with "Show more". */
// const LONG_TEXT_FIELDS = new Set(['prompt', 'rule', 'detectedIntent', 'intent', 'description', 'body']);
// const LONG_TEXT_LENGTH = 120;

// const ACTION_LABELS: Record<string, string> = {
//     created: 'Created',
//     updated: 'Updated',
//     deleted: 'Deleted',
// };

// const actionLabel = (action: string): string =>
//     ACTION_LABELS[action] || (action ? action.charAt(0).toUpperCase() + action.slice(1) : 'Changed');

// const pad = (value: number) => String(value).padStart(2, '0');

// const localDay = (value: string): string => {
//     const date = new Date(value);
//     if (Number.isNaN(date.getTime())) return '';
//     return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
// };

// /** hh:mm A */
// const localTime = (value: string): string => {
//     const date = new Date(value);
//     if (Number.isNaN(date.getTime())) return '';
//     const hours = date.getHours();
//     return `${pad(hours % 12 || 12)}:${pad(date.getMinutes())} ${hours < 12 ? 'AM' : 'PM'}`;
// };

// const asText = (value: HistoryValue): string => {
//     if (value === null || value === undefined || value === '') return EMPTY;
//     if (Array.isArray(value)) return value.length ? value.join(', ') : EMPTY;
//     return String(value);
// };

// const isLong = (change: HistoryChange): boolean => {
//     if (LONG_TEXT_FIELDS.has(change.field)) return true;
//     return [change.from, change.to].some((value) => typeof value === 'string' && value.length > LONG_TEXT_LENGTH);
// };

// /** Clamped value with a "Show more" toggle when the text overflows two lines. */
// const ClampedText = ({ text, className }: { text: string; className: string }) => {
//     const ref = useRef<HTMLSpanElement | null>(null);
//     const [expanded, setExpanded] = useState(false);
//     const [overflows, setOverflows] = useState(false);

//     useLayoutEffect(() => {
//         const el = ref.current;
//         if (!el || expanded) return;
//         setOverflows(el.scrollHeight > el.clientHeight + 1);
//     }, [text, expanded]);

//     return (
//         <span className="history-timeline__clamp-wrap">
//             <span ref={ref} className={`${className} history-timeline__clamp${expanded ? ' is-expanded' : ''}`}>
//                 {text}
//             </span>
//             {(overflows || expanded) && (
//                 <button type="button" className="history-timeline__more-btn" onClick={() => setExpanded((open) => !open)}>
//                     {expanded ? 'Show less' : 'Show more'}
//                 </button>
//             )}
//         </span>
//     );
// };

// const ChangeLine = ({ change, created }: { change: HistoryChange; created: boolean }) => {
//     const added = change.added ?? [];
//     const removed = change.removed ?? [];
//     const isList = Array.isArray(change.from) || Array.isArray(change.to);

//     // Lists: show what was added and removed rather than both full lists.
//     if (isList && (added.length > 0 || removed.length > 0)) {
//         return (
//             <li className="history-timeline__line">
//                 <span className="history-timeline__label">{change.label} : </span>
//                 {added.length > 0 && <span className="history-timeline__new">+ {added.join(', ')}</span>}
//                 {added.length > 0 && removed.length > 0 && <span className="history-timeline__sep"> </span>}
//                 {removed.length > 0 && <span className="history-timeline__old">− {removed.join(', ')}</span>}
//             </li>
//         );
//     }

//     const long = isLong(change);
//     const renderValue = (value: HistoryValue, className: string) => {
//         const text = asText(value);
//         return long && text !== EMPTY
//             ? <ClampedText text={text} className={className} />
//             : <span className={className}>{text}</span>;
//     };

//     return (
//         <li className={`history-timeline__line${long ? ' is-long' : ''}`}>
//             <span className="history-timeline__label">{change.label} : </span>
//             {created && change.from === null ? (
//                 renderValue(change.to, 'history-timeline__new')
//             ) : (
//                 <>
//                     {renderValue(change.from, 'history-timeline__old')}
//                     <span className="history-timeline__arrow"> → </span>
//                     {renderValue(change.to, 'history-timeline__new')}
//                 </>
//             )}
//         </li>
//     );
// };

// const HistoryTimeline = ({
//     items,
//     loading,
//     onLoadMore,
//     hasMore = false,
//     error = '',
//     title = 'History',
// }: HistoryTimelineProps) => {
//     const renderBody = () => {
//         if (loading && items.length === 0) {
//             return (
//                 <div className="history-timeline__skeleton" aria-busy="true" aria-label="Loading history">
//                     <span />
//                     <span />
//                     <span />
//                 </div>
//             );
//         }
//         if (error && items.length === 0) return <p className="history-timeline__status">{error}</p>;
//         if (items.length === 0) return <p className="history-timeline__status">No history yet</p>;

//         return (
//             <>
//                 <ol className="history-timeline__list">
//                     {items.map((item, index) => {
//                         const day = localDay(item.createdAt);
//                         const showDay = index === 0 || localDay(items[index - 1].createdAt) !== day;
//                         const created = item.action === 'created';
//                         return (
//                             <li key={item.id || index} className={`history-timeline__entry${showDay ? ' has-day' : ''}`}>
//                                 {showDay && <span className="history-timeline__day">{day || '–'}</span>}
//                                 <p className="history-timeline__who">
//                                     <span>{item.actor?.name || item.actor?.email || 'System'}</span>{' '}
//                                     <strong>
//                                         {actionLabel(item.action)}
//                                         {item.status ? ` : ${item.status}` : ''}
//                                     </strong>{' '}
//                                     <span>{localTime(item.createdAt)}</span>
//                                 </p>
//                                 {(item.changes.length > 0 || item.messages.length > 0) && (
//                                     <ul className="history-timeline__lines">
//                                         {item.changes.map((change, i) => (
//                                             <ChangeLine key={`${change.field || change.label}-${i}`} change={change} created={created} />
//                                         ))}
//                                         {item.messages.map((message, i) => (
//                                             <li key={`message-${i}`} className="history-timeline__line">{message}</li>
//                                         ))}
//                                     </ul>
//                                 )}
//                             </li>
//                         );
//                     })}
//                 </ol>
//                 {error && <p className="history-timeline__status">{error}</p>}
//                 {hasMore && onLoadMore && (
//                     <div className="history-timeline__footer">
//                         <button type="button" className="btn-new" disabled={loading} onClick={onLoadMore}>
//                             {loading ? 'Loading…' : 'Load more'}
//                         </button>
//                     </div>
//                 )}
//             </>
//         );
//     };

//     return (
//         <section className="history-timeline" aria-label={title}>
//             <h6 className="history-timeline__title">{title}</h6>
//             <div className="history-timeline__body">{renderBody()}</div>
//         </section>
//     );
// };

// /** Normalise one raw item from any feature's /history endpoint. */
// export const normalizeHistoryItem = (raw: any, index = 0): HistoryItem => {
//     const text = (value: unknown) => (typeof value === 'string' ? value : '');
//     const value = (input: unknown): HistoryValue => {
//         if (Array.isArray(input)) return input.map((item) => String(item ?? '')).filter(Boolean);
//         if (input === null || input === undefined || input === '') return null;
//         return String(input);
//     };
//     const list = (input: unknown): string[] =>
//         Array.isArray(input) ? input.map((item) => String(item ?? '')).filter(Boolean) : [];
//     return {
//         id: text(raw?.id) || `history-${index}`,
//         action: text(raw?.action),
//         status: text(raw?.status),
//         actor: raw?.actor && typeof raw.actor === 'object'
//             ? { id: text(raw.actor.id), name: text(raw.actor.name), email: text(raw.actor.email) }
//             : null,
//         changes: (Array.isArray(raw?.changes) ? raw.changes : []).map((change: any) => ({
//             field: text(change?.field),
//             label: text(change?.label) || text(change?.field),
//             from: value(change?.from),
//             to: value(change?.to),
//             added: list(change?.added),
//             removed: list(change?.removed),
//         })),
//         messages: list(raw?.messages),
//         createdAt: text(raw?.createdAt),
//     };
// };

// export default HistoryTimeline;



import { useLayoutEffect, useRef, useState } from 'react';
import '@styles/history-timeline.css';

/**
 * Change history timeline. Every feature's history endpoint returns the same
 * item shape, so a screen only needs to fetch its own URL and pass the items here.
 */

export type HistoryValue = string | string[] | null;

export interface HistoryChange {
    field: string;
    label: string;
    from: HistoryValue;
    to: HistoryValue;
    added?: string[];
    removed?: string[];
}

export interface HistoryItem {
    id: string;
    action: string;
    status?: string;
    actor: { id?: string; name?: string; email?: string } | null;
    changes: HistoryChange[];
    messages: string[];
    createdAt: string;
}

export interface HistoryTimelineProps {
    items: HistoryItem[];
    loading: boolean;
    /** Called for "Load more"; omit or pass hasMore=false to hide the button. */
    onLoadMore?: () => void;
    hasMore?: boolean;
    error?: string;
    title?: string;
}

const EMPTY = '. . .';

/** Fields whose values are long text: clamp to 2 lines with "Show more". */
const LONG_TEXT_FIELDS = new Set(['prompt', 'rule', 'detectedIntent', 'intent', 'description', 'body']);
const LONG_TEXT_LENGTH = 120;

const ACTION_LABELS: Record<string, string> = {
    created: 'Created',
    updated: 'Updated',
    deleted: 'Deleted',
};

const actionLabel = (action: string): string =>
    ACTION_LABELS[action] || (action ? action.charAt(0).toUpperCase() + action.slice(1) : 'Changed');

const pad = (value: number) => String(value).padStart(2, '0');

const localDay = (value: string): string => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
};

/** hh:mm A */
const localTime = (value: string): string => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const hours = date.getHours();
    return `${pad(hours % 12 || 12)}:${pad(date.getMinutes())} ${hours < 12 ? 'AM' : 'PM'}`;
};

const asText = (value: HistoryValue): string => {
    if (value === null || value === undefined || value === '') return EMPTY;
    if (Array.isArray(value)) return value.length ? value.join(', ') : EMPTY;
    return String(value);
};

const isLong = (change: HistoryChange): boolean => {
    if (LONG_TEXT_FIELDS.has(change.field)) return true;
    return [change.from, change.to].some((value) => typeof value === 'string' && value.length > LONG_TEXT_LENGTH);
};

/** Clamped value with a "Show more" toggle when the text overflows two lines. */
const ClampedText = ({ text, className }: { text: string; className: string }) => {
    const ref = useRef<HTMLSpanElement | null>(null);
    const [expanded, setExpanded] = useState(false);
    const [overflows, setOverflows] = useState(false);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || expanded) return;
        setOverflows(el.scrollHeight > el.clientHeight + 1);
    }, [text, expanded]);

    return (
        <span className="history-timeline-clamp-wrap">
            <span ref={ref} className={`${className} history-timeline-clamp${expanded ? ' is-expanded' : ''}`}>
                {text}
            </span>
            {(overflows || expanded) && (
                <button type="button" className="history-timeline-more-btn" onClick={() => setExpanded((open) => !open)}>
                    {expanded ? 'Show less' : 'Show more'}
                </button>
            )}
        </span>
    );
};

const ChangeLine = ({ change, created }: { change: HistoryChange; created: boolean }) => {
    const added = change.added ?? [];
    const removed = change.removed ?? [];
    const isList = Array.isArray(change.from) || Array.isArray(change.to);

    // Lists: show what was added and removed rather than both full lists.
    if (isList && (added.length > 0 || removed.length > 0)) {
        return (
            <li className="history-timeline-line">
                <span className="history-timeline-label">{change.label} : </span>
                {added.length > 0 && <span className="history-timeline-new">+ {added.join(', ')}</span>}
                {added.length > 0 && removed.length > 0 && <span className="history-timeline-sep"> </span>}
                {removed.length > 0 && <span className="history-timeline-old">− {removed.join(', ')}</span>}
            </li>
        );
    }

    const long = isLong(change);
    const renderValue = (value: HistoryValue, className: string) => {
        const text = asText(value);
        return long && text !== EMPTY
            ? <ClampedText text={text} className={className} />
            : <span className={className}>{text}</span>;
    };

    return (
        <li className={`history-timeline-line${long ? ' is-long' : ''}`}>
            <span className="history-timeline-label">{change.label} : </span>
            {created && change.from === null ? (
                renderValue(change.to, 'history-timeline-new')
            ) : (
                <>
                    {renderValue(change.from, 'history-timeline-old')}
                    <span className="history-timeline-arrow"> → </span>
                    {renderValue(change.to, 'history-timeline-new')}
                </>
            )}
        </li>
    );
};

const HistoryTimeline = ({
    items,
    loading,
    onLoadMore,
    hasMore = false,
    error = '',
    title = 'History',
}: HistoryTimelineProps) => {
    const renderBody = () => {
        if (loading && items.length === 0) {
            return (
                <div className="history-timeline-skeleton" aria-busy="true" aria-label="Loading history">
                    <span />
                    <span />
                    <span />
                </div>
            );
        }
        if (error && items.length === 0) return <p className="history-timeline-status">{error}</p>;
        if (items.length === 0) return <p className="history-timeline-status">No history yet</p>;

        return (
            <>
                <ol className="history-timeline-list">
                    {items.map((item, index) => {
                        const day = localDay(item.createdAt);
                        const showDay = index === 0 || localDay(items[index - 1].createdAt) !== day;
                        const created = item.action === 'created';
                        return (
                            <li key={item.id || index} className={`history-timeline-entry-user history-timeline-entry${showDay ? ' has-day' : ''}`}>
                                {showDay && <span className="history-timeline-day">{day || '–'}</span>}
                               <div className="history-timeline-who-wrapper">
                                    <p className="history-timeline-who">
                                        <span>{item.actor?.name || item.actor?.email || 'System'}</span>{' '}                                    
                                        <span>{localTime(item.createdAt)}</span>                                        
                                    </p>
                                    <span className="history-timeline-Updated">
                                            {actionLabel(item.action)}
                                            {item.status ? ` : ${item.status}` : ''}
                                    </span>{' '}
                                </div>
                                {(item.changes.length > 0 || item.messages.length > 0) && (
                                    <ul className="history-timeline-lines">
                                        {item.changes.map((change, i) => (
                                            <ChangeLine key={`${change.field || change.label}-${i}`} change={change} created={created} />
                                        ))}
                                        {item.messages.map((message, i) => (
                                            <li key={`message-${i}`} className="history-timeline-line">{message}</li>
                                        ))}
                                    </ul>
                                )}
                            </li>
                        );
                    })}
                </ol>
                {error && <p className="history-timeline-status">{error}</p>}
                {hasMore && onLoadMore && (
                    <div className="history-timeline-footer">
                        <button type="button" className="btn-new" disabled={loading} onClick={onLoadMore}>
                            {loading ? 'Loading…' : 'Load more'}
                        </button>
                    </div>
                )}
            </>
        );
    };

    return (
        <div className="history-timeline-wrapper">
            <h6 className="history-timeline-title">{title}</h6>
            <section className="history-timeline" aria-label={title}>                
                <div className="history-timeline-body">{renderBody()}</div>
            </section>
        </div>
    );
};

/** Normalise one raw item from any feature's /history endpoint. */
export const normalizeHistoryItem = (raw: any, index = 0): HistoryItem => {
    const text = (value: unknown) => (typeof value === 'string' ? value : '');
    const value = (input: unknown): HistoryValue => {
        if (Array.isArray(input)) return input.map((item) => String(item ?? '')).filter(Boolean);
        if (input === null || input === undefined || input === '') return null;
        return String(input);
    };
    const list = (input: unknown): string[] =>
        Array.isArray(input) ? input.map((item) => String(item ?? '')).filter(Boolean) : [];
    return {
        id: text(raw?.id) || `history-${index}`,
        action: text(raw?.action),
        status: text(raw?.status),
        actor: raw?.actor && typeof raw.actor === 'object'
            ? { id: text(raw.actor.id), name: text(raw.actor.name), email: text(raw.actor.email) }
            : null,
        changes: (Array.isArray(raw?.changes) ? raw.changes : []).map((change: any) => ({
            field: text(change?.field),
            label: text(change?.label) || text(change?.field),
            from: value(change?.from),
            to: value(change?.to),
            added: list(change?.added),
            removed: list(change?.removed),
        })),
        messages: list(raw?.messages),
        createdAt: text(raw?.createdAt),
    };
};

export default HistoryTimeline;