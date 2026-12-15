import React from 'react';
import editIcon from "@images/edit2-icon.svg"
import editIconHover from "@images/edit2-icon-hover.svg"
import deleteIcon from "@images/trash-icon.svg"
import deleteIconHover from "@images/trash-icon-hover.svg"
import { formatDate, TimeFormat } from '@utils/dateUtil';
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
    value?: string | string[] | boolean;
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
        case 'forward':
            return `Forward to : ${Array.isArray(value) ? value.join(', ') : (value || 'email')}`;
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

const RulesList: React.FC<RulesListProps> = ({ rules = [], onEdit, onDelete }) => {
    if (!rules || rules.length === 0) {
        return (
            <div className="w-100 text-center p-3 fs-12-commom">No rules found.</div>
        );
    }

    return (
        <div id="rulesList" className="settings-rule-list">
            {rules.map((rule) => {
                const conditions = rule.conditions ?? [];
                const actions = (rule.actions ?? []).map(formatAction).filter(Boolean);

                return (
                    <div key={rule._id} className="settings-rule-card">
                        <div className="settings-rule-body">
                            <div className="settings-rule-label">Matches:</div>
                            {conditions.length === 0 ? (
                                <div className="settings-rule-line">
                                    <span className="settings-rule-chip">No conditions</span>
                                </div>
                            ) : conditions.map((condition, i) => {
                                const isRange = isRangeValue(condition.value);
                                const operator = isRange || implicitOperators.has(condition.operator)
                                    ? ''
                                    : operatorMap[condition.operator] || condition.operator;
                                return (
                                    <div key={i} className="settings-rule-line">
                                        {i > 0 && <span className="settings-rule-logic">{rule.logic ?? 'AND'}</span>}
                                        <span className="settings-rule-field">
                                            {fieldMap[condition.field] || condition.field}
                                            {operator && <span className="settings-rule-operator"> {operator}</span>}
                                        </span>
                                        {conditionChips(condition).map((chip, ci) => (
                                            <span key={ci} className="settings-rule-chip">{chip}</span>
                                        ))}
                                    </div>
                                );
                            })}

                            <div className="settings-rule-label mt-2">Do this:</div>
                            <div className="settings-rule-line">
                                {actions.length === 0
                                    ? <span className="settings-rule-chip">No actions</span>
                                    : actions.map((text, ai) => (
                                        <span key={ai} className="settings-rule-chip">{text}</span>
                                    ))}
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