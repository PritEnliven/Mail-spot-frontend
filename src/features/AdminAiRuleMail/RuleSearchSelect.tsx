import closeIcon from '@images/close-icon.svg';
import closeIconHover from '@images/close-icon-hover.svg';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import { useEffect, useRef, useState } from 'react';

export interface RuleSearchOption {
    id: string;
    label: string;
    detail?: string;
}

interface RuleSearchSelectProps {
    inputId: string;
    placeholder: string;
    selected: RuleSearchOption[];
    options: RuleSearchOption[];
    query: string;
    loading?: boolean;
    emptyText: string;
    onQueryChange: (value: string) => void;
    onSelect: (option: RuleSearchOption) => void;
    onRemove: (id: string) => void;
    /** Don't draw the selected chips inside the box (the caller lists them). */
    hideSelected?: boolean;
    /** Icon shown at the start of the input. */
    leadingIcon?: string;
}

const RuleSearchSelect = ({
    inputId,
    placeholder,
    selected,
    options,
    query,
    loading = false,
    emptyText,
    onQueryChange,
    onSelect,
    onRemove,
    hideSelected = false,
    leadingIcon,
}: RuleSearchSelectProps) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        const handlePointerDown = (event: MouseEvent) => {
            if (rootRef.current?.contains(event.target as Node)) return;
            setOpen(false);
        };
        document.addEventListener('mousedown', handlePointerDown);
        return () => document.removeEventListener('mousedown', handlePointerDown);
    }, [open]);

    const available = options.filter((option) => !selected.some((item) => item.id === option.id));

    return (
        <div className={`admin-group-rule-picker${leadingIcon ? ' has-leading-icon' : ''}`} ref={rootRef}>
            <div className="admin-group-rule-picker__box admin-file-extension-combo">
                {leadingIcon && <img src={leadingIcon} alt="" className="admin-group-rule-picker__icon" />}
                {!hideSelected && selected.map((option) => (
                    <span key={option.id} className="input-tag admin-group-rule-chip">
                        {option.label}
                        <button
                            type="button"
                            className="ms-2 hover-link btn p-0 bg-transparent border-0"
                            aria-label={`Remove ${option.label}`}
                            onClick={() => onRemove(option.id)}
                        >
                            <InteractiveIcon
                                defaultIcon={closeIcon}
                                hoverIcon={closeIconHover}
                                activeIcon=""
                                isActive={false}
                                alt=""
                                className="interactive-icon hover-image"
                                renderAs="img"
                                tooltip="Remove"
                            />
                        </button>
                    </span>
                ))}
                <input
                    id={inputId}
                    type="search"
                    className="form-control admin-group-rule-picker__input"
                    placeholder={placeholder}
                    value={query}
                    autoComplete="off"
                    onChange={(event) => {
                        onQueryChange(event.target.value);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                />
                {open && (
                    <div className="admin-file-extension-combo__menu" role="listbox">
                        {loading ? (
                            <p className="admin-file-extension-combo__empty">Searching…</p>
                        ) : available.length === 0 ? (
                            <p className="admin-file-extension-combo__empty">{emptyText}</p>
                        ) : (
                            <ul className="admin-file-extension-combo__list">
                                {available.map((option) => (
                                    <li key={option.id}>
                                        <button
                                            type="button"
                                            className="admin-file-extension-combo__option"
                                            onMouseDown={(event) => event.preventDefault()}
                                            onClick={() => {
                                                onSelect(option);
                                                onQueryChange('');
                                                setOpen(false);
                                            }}
                                        >
                                            <span>{option.label}</span>
                                            {option.detail ? <span className="admin-group-rule-picker__detail">{option.detail}</span> : null}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default RuleSearchSelect;
