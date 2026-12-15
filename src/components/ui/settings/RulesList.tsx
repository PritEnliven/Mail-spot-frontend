import React from 'react';
import { useAuth } from '@context/AuthContext';
import editIcon from "@images/edit2-icon.svg"
import editIconHover from "@images/edit2-icon-hover.svg"
import deleteIcon from "@images/trash-icon.svg"
import deleteIconHover from "@images/trash-icon-hover.svg"
import { formatDate, TimeFormat } from '@utils/dateUtil';
import {
    formatForwardStatusLabel,
    forwardEntriesFromActions,
    isForwardActionType,
    type ForwardRecipientEntry,
} from '@utils/ruleForwardUtil';
import InteractiveIcon from '../InteractiveIcon';

export interface RangeValue {
    min?: number;
    max?: number;
    start?: string;
    end?: string;
}

export type ConditionValue = string | number | boolean | string[] | RangeValue | null;

export interface Condition {
    field: string;
    operator: string;
    value: ConditionValue;
}

export interface Action {
    type: string;
    value?: string | string[] | boolean | ForwardRecipientEntry[];
    folderKey?: string;
    emails?: string[];
    forwardEmails?: string[];
}

export interface Rule {
    _id: string;
    name?: string;
    description?: string;
    conditions: Condition[];
    actions: Action[];
    logic?: 'AND' | 'OR';
    order?: number;
    stopProcessingMore?: boolean;
    isActive?: boolean;
    trigger?: string;
}

interface RulesListProps {
    rules: Rule[];
    onEdit?: (rule: Rule) => void;
    onDelete?: (id: string) => void;
    onReRequestForward?: (rule: Rule, email: string) => Promise<void> | void;
    reRequestingKey?: string | null;
}

const fieldMap: Record<string, string> = {
    from: 'From',
    to: 'To',
    subject: 'Subject',
    size: 'Size',
    receivedAt: 'Received',
    hasAttachments: 'Attachments',
};

const operatorMap: Record<string, string> = {
    equals: 'equals',
    notEquals: 'does not equal',
    contains: 'contains',
    notContains: 'does not contain',
    startsWith: 'starts with',
    endsWith: 'ends with',
    in: 'is in',
    notIn: 'is not in',
    range: 'is',
};

const formatBytes = (bytes: number): string => {
    if (!Number.isFinite(bytes)) return '';
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
        size /= 1024;
        unitIndex++;
    }
    return `${Number(size.toFixed(size % 1 === 0 ? 0 : 1))} ${units[unitIndex]}`;
};

const isRangeValue = (value: ConditionValue): value is RangeValue =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const formatRange = (field: string, range: RangeValue): string => {
    const isDateRange = range.start !== undefined || range.end !== undefined;

    const format = (input: number | string | undefined): string => {
        if (input === undefined || input === null || input === '') return '';
        return isDateRange
            ? String(formatDate(String(input), TimeFormat.DD_MM_YYYY))
            : formatBytes(Number(input));
    };

    const start = format(isDateRange ? range.start : range.min);
    const end = format(isDateRange ? range.end : range.max);

    if (start && end) return `between ${start} and ${end}`;
    if (start) return isDateRange ? `on or after ${start}` : `more than ${start}`;
    if (end) return isDateRange ? `on or before ${end}` : `less than ${end}`;
    return `${fieldMap[field] || field} range`;
};

const formatConditionValue = (field: string, value: ConditionValue): string => {
    if (value === null || value === undefined) return '';
    if (Array.isArray(value)) return value.join(', ');
    if (isRangeValue(value)) return formatRange(field, value);
    if (typeof value === 'boolean') return value ? 'yes' : 'no';
    return String(value);
};

export const formatCondition = (condition: Condition): string => {
    if (!condition) return '';
    const { field, operator, value } = condition;

    const label = fieldMap[field] || field;
    const displayValue = formatConditionValue(field, value);
    const operatorLabel = operatorMap[operator] || operator;

    return `${label} ${operatorLabel} ${displayValue}`.replace(/\s+/g, ' ').trim();
};

const formatFolderName = (folder: string): string => folder.replace(/^INBOX\./, '');

const formatAction = (action: Action): string => {
    if (!action) return '';
    const { type, value, folderKey } = action;

    switch (type) {
        case 'markAsRead':
            return value ? 'Mark as read' : 'Mark as unread';
        case 'moveToFolder': {
            const folder = folderKey || (typeof value === 'string' ? value : '');
            return `Move to ${folder ? formatFolderName(folder) : 'folder'}`;
        }
        case 'label':
            return `Apply label : ${value || ''}`;
        case 'forwardTo':
        case 'forwardIt':
        case 'forward': {
            const entries = forwardEntriesFromActions([action]);
            return `Forward to ${entries.length ? entries.map((e) => e.email).join(', ') : 'email'}`;
        }
        default:
            return type;
    }
};

// Operators that read naturally without words ("From  a@x.com") — others are spelled out.
const implicitOperators = new Set(['equals', 'in']);

const conditionChips = (condition: Condition): string[] => {
    const { field, value } = condition;
    if (value === null || value === undefined || value === '') return [];
    if (Array.isArray(value)) return value.map(String).filter(Boolean);
    return [formatConditionValue(field, value)];
};

const RulesList: React.FC<RulesListProps> = ({
    rules = [],
    onEdit,
    onDelete,
    onReRequestForward,
    reRequestingKey = null,
}) => {
    const { isOrgWorkspace } = useAuth();

    if (!rules || rules.length === 0) {
        return (
            <div className="w-100 text-center p-3 fs-12-commom">No rules found.</div>
        );
    }

    return (
        <div id="rulesList" className="settings-rule-list">
            {rules.map((rule) => {
                const conditionText = rule.conditions?.length
                    ? rule.conditions.map(c => formatCondition(c)).join(` ${rule.logic} `)
                    : 'No conditions';

                const forwardEntries = forwardEntriesFromActions(rule.actions);
                const showForwardApproval = isOrgWorkspace && forwardEntries.length > 0;
                const nonForwardActions = showForwardApproval
                    ? (rule.actions || []).filter((a) => !isForwardActionType(a?.type))
                    : (rule.actions || []);
                const actionsText = nonForwardActions.length
                    ? nonForwardActions.map(a => formatAction(a)).join(', ')
                    : (showForwardApproval ? '' : 'No actions');
                const hasPendingForward = showForwardApproval && forwardEntries.some((entry) => entry.status === 'pending');

                return (
                    <div key={rule._id} className="single-filter-blocked-box">
                        <div className="d-flex align-items-center justify-content-between w-100">
                            <div className="d-block">
                                <p className="m-0">
                                    <span className="fs-12-commom me-1">Matches:</span>
                                    <span className="fs-12-commom"><strong>{conditionText}</strong></span>
                                </p>
                                {actionsText && (
                                    <span className="fs-12-commom d-block">Do this: {actionsText}</span>
                                )}
                                {showForwardApproval && (
                                    <div className="rule-forward-summary mt-1">
                                        <span className="fs-12-commom me-1">
                                            {actionsText ? 'Forward to:' : 'Do this: Forward to'}
                                        </span>
                                        <div className="rule-forward-entry-list">
                                            {forwardEntries.map((entry) => {
                                                const requestKey = `${rule._id}:${entry.email}`;
                                                const isReRequesting = reRequestingKey === requestKey;
                                                return (
                                                    <span
                                                        key={entry.email}
                                                        className="rule-forward-entry-chip"
                                                        title={
                                                            entry.status === 'rejected' && entry.rejectionReason
                                                                ? `Rejected: ${entry.rejectionReason}`
                                                                : undefined
                                                        }
                                                    >
                                                        <span className="rule-forward-entry-email">{entry.email}</span>
                                                        <span
                                                            className={`rule-forward-status-badge rule-forward-status-badge--${entry.status}`}
                                                        >
                                                            {formatForwardStatusLabel(entry.status)}
                                                        </span>
                                                        {entry.status === 'rejected' && onReRequestForward && (
                                                            <button
                                                                type="button"
                                                                className="rule-forward-rerequest-btn"
                                                                disabled={isReRequesting}
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    e.stopPropagation();
                                                                    void onReRequestForward(rule, entry.email);
                                                                }}
                                                            >
                                                                {isReRequesting ? 'Requesting...' : 'Re-request'}
                                                            </button>
                                                        )}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                        {forwardEntries.some((entry) => entry.status === 'rejected' && entry.rejectionReason) && (
                                            <span className="rule-forward-rejected-note">
                                                {forwardEntries
                                                    .filter((entry) => entry.status === 'rejected' && entry.rejectionReason)
                                                    .map((entry) => `${entry.email}: ${entry.rejectionReason}`)
                                                    .join(' | ')}
                                            </span>
                                        )}
                                        {hasPendingForward && (
                                            <span className="rule-forward-pending-note">
                                                Emails forward only after admin approval.
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="settings-row-actions align-self-start">
                                <a
                                    className="hover-link d-flex align-items-center"
                                    onClick={() => onEdit?.(rule)}
                                >
                                    <InteractiveIcon
                                        defaultIcon={editIcon}
                                        hoverIcon={editIconHover}
                                        activeIcon=""
                                        isActive={false}
                                        alt=""
                                        className="interactive-icon hover-image"
                                        renderAs="img"
                                        tooltip="Edit"
                                    />
                                </a>
                                <a
                                    className="hover-link d-flex align-items-center icon-hover-effect"
                                    onClick={() => onDelete?.(rule._id)}
                                >
                                    <InteractiveIcon
                                        defaultIcon={deleteIcon}
                                        hoverIcon={deleteIconHover}
                                        activeIcon=""
                                        isActive={false}
                                        alt=""
                                        className="interactive-icon hover-image"
                                        renderAs="img"
                                        tooltip="Delete"
                                    />
                                </a>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default RulesList;