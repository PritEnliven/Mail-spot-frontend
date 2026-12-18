import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import SimpleBar from 'simplebar-react'; // jaise baaki project me import hai, wahi use karo

export type TooltipRecipient = {
    name?: string;
    email?: string;
};

type Position = {
    top: number;
    left: number;
    caretLeft: number;
    placement: 'top' | 'bottom';
};

const GAP = 10;
const VIEWPORT_MARGIN = 8;
const CLOSE_DELAY_MS = 150;

type TooltipProps = {
    /** Jo hamesha dikhta hai (jaise "+5" ya koi text/icon). */
    trigger: ReactNode;
    /** Tooltip ke andar ka apna HTML. */
    children: ReactNode;
    /** "gradient" has a blue glow at the bottom, "dark" is plain. */
    variant?: 'gradient' | 'dark';
    /** Extra class for the trigger. */
    className?: string;
    /** Extra class for the tooltip box. */
    tooltipClassName?: string;
    /** Trigger ka tag. */
    triggerAs?: 'button' | 'span';
    ariaLabel?: string;
    /** Hover / focus must last this long (ms) before the tooltip opens. A click opens it at once. */
    openDelay?: number;
    /**
     * CSS selector of an ancestor of the trigger (e.g. the mail row). When set, the tooltip takes
     * that element's width and sits flush below it (or above if no room); the caret still points at the trigger.
     */
    anchorSelector?: string;
};

/**
 * Generic tooltip: hover / focus / tap par khulta hai, portal me render hota hai.
 * Andar ka content `children` se aata hai.
 */
const Tooltip = ({
    trigger,
    children,
    variant = 'gradient',
    className = '',
    tooltipClassName = '',
    triggerAs = 'button',
    ariaLabel,
    openDelay = 0,
    anchorSelector,
}: TooltipProps) => {
    const triggerRef = useRef<HTMLElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const closeTimerRef = useRef<number | null>(null);
    const openTimerRef = useRef<number | null>(null);
    const [open, setOpen] = useState(false);
    // const [isOpen, setOpen] = useState(false);   
    // const KEEP_OPEN = true;
    // const open = KEEP_OPEN || isOpen;
    const [pos, setPos] = useState<Position | null>(null);

    const cancelClose = () => {
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    };

    const cancelOpen = () => {
        if (openTimerRef.current !== null) {
            window.clearTimeout(openTimerRef.current);
            openTimerRef.current = null;
        }
    };

    const show = () => {
        cancelClose();
        cancelOpen();
        setOpen(true);
    };

    // Hover / focus: wait `openDelay` first, so a passing pointer does not open it.
    const showAfterDelay = () => {
        if (openDelay <= 0) {
            show();
            return;
        }
        cancelClose();
        if (open || openTimerRef.current !== null) return;
        openTimerRef.current = window.setTimeout(() => {
            openTimerRef.current = null;
            setOpen(true);
        }, openDelay);
    };

    // Delay closing so the pointer can cross the gap into the tooltip.
    const hide = () => {
        cancelOpen();
        cancelClose();
        closeTimerRef.current = window.setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
    };

    // Clear any pending timers on unmount.
    useEffect(() => () => {
        cancelClose();
        cancelOpen();
    }, []);

    // Place the tooltip below the trigger, or above if there is no room.
    useLayoutEffect(() => {
        const triggerEl = triggerRef.current;
        const panel = panelRef.current;
        if (!open || !triggerEl || !panel) {
            setPos(null);
            return;
        }
        const anchorEl = anchorSelector ? triggerEl.closest<HTMLElement>(anchorSelector) : null;
        const place = () => {
            const t = triggerEl.getBoundingClientRect();
            const centerX = t.left + t.width / 2;
            if (anchorEl) {
                // Full width of the anchor, flush against its bottom (or top) edge.
                const a = anchorEl.getBoundingClientRect();
                panel.style.width = `${a.width}px`;
                panel.style.maxWidth = 'none';
                const aw = panel.offsetWidth;
                const ah = panel.offsetHeight;
                const fits = a.bottom + ah <= window.innerHeight - VIEWPORT_MARGIN;
                const placement = fits || a.top - ah < VIEWPORT_MARGIN ? 'bottom' : 'top';
                setPos({
                    top: placement === 'bottom' ? a.bottom : a.top - ah,
                    left: a.left,
                    caretLeft: Math.min(Math.max(14, centerX - a.left), aw - 14),
                    placement,
                });
                return;
            }
            const w = panel.offsetWidth;
            const h = panel.offsetHeight;
            const left = Math.min(
                Math.max(VIEWPORT_MARGIN, centerX - w / 2),
                window.innerWidth - w - VIEWPORT_MARGIN,
            );
            const fitsBelow = t.bottom + GAP + h <= window.innerHeight - VIEWPORT_MARGIN;
            const placement = fitsBelow || t.top - GAP - h < VIEWPORT_MARGIN ? 'bottom' : 'top';
            const top = placement === 'bottom' ? t.bottom + GAP : t.top - GAP - h;
            setPos({ top, left, caretLeft: Math.min(Math.max(14, centerX - left), w - 14), placement });
        };
        place();
        // Content that loads after opening (e.g. AI summary) changes the size: place it again.
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(place) : null;
        observer?.observe(panel);
        return () => observer?.disconnect();
        // `children` ko dependency nahi banaya: har render par naya hota hai (loop ho jayega).
    }, [open, anchorSelector]);

    useEffect(() => {
        if (!open) return;
        const close = () => setOpen(false);
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') close();
        };
        // Close on a tap outside (needed for touch screens).
        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node;
            if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
            close();
        };
        // A fixed tooltip would drift while the page scrolls, so close it.
        // Scrolling inside the tooltip itself must keep it open.
        const onScroll = (event: Event) => {
            if (panelRef.current?.contains(event.target as Node)) return;
            close();
        };
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('scroll', onScroll, true);
        window.addEventListener('resize', close);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('scroll', onScroll, true);
            window.removeEventListener('resize', close);
        };
    }, [open]);

    const handleTriggerClick = (event: MouseEvent) => {
        event.stopPropagation();
        show();
    };

    const triggerProps = {
        ref: triggerRef as any,
        className: `detail-tip-recipients-trigger ${className}`.trim(),
        'aria-label': ariaLabel,
        'aria-expanded': open,
        onMouseEnter: showAfterDelay,
        onMouseLeave: hide,
        onFocus: showAfterDelay,
        onBlur: hide,
        onClick: handleTriggerClick,
    };

    return (
        <>
            {triggerAs === 'button' ? (
                <button type="button" {...triggerProps}>{trigger}</button>
            ) : (
                <span tabIndex={0} {...triggerProps}>{trigger}</span>
            )}

            {/* Portal avoids clipping by table cells and scroll containers. */}
            {open && createPortal(
                <div
                    ref={panelRef}
                    role="tooltip"
                    className={`detail-tip-recipients detail-tip-recipients-${variant} detail-tip-recipients-${pos?.placement || 'bottom'} ${tooltipClassName}`.trim()}
                    style={{
                        top: pos?.top ?? 0,
                        left: pos?.left ?? 0,
                        visibility: pos ? 'visible' : 'hidden',
                        ['--caret-left' as string]: `${pos?.caretLeft ?? 0}px`,
                        ['--caret-mix' as string]: `${pos && panelRef.current ? (pos.caretLeft / panelRef.current.offsetWidth) * 100 : 0}%`,
                    }}
                    onMouseEnter={cancelClose}
                    onMouseLeave={hide}
                    // Stop clicks from reaching the parent row through the portal.
                    onClick={(event) => event.stopPropagation()}
                >
                    {/* Common scroll: har tooltip (list, sections, apna HTML) me aayega */}
                    <SimpleBar className="detail-tip-scroll" autoHide={false} forceVisible="y">
                        {children}
                    </SimpleBar>
                </div>,
                document.body,
            )}
        </>
    );
};

export type TooltipSection = {
    /** Chhota badge, jaise "Rule" ya "Detected intent". */
    label: string;
    /** Badge ke neeche ka text. */
    text: ReactNode;
    /** Badge ke pehle ka icon (optional). */
    icon?: ReactNode;
};

type RecipientsTooltipProps = {
    /** Extra recipients. Dene par list dikhti hai aur trigger "+N" hota hai. */
    recipients?: TooltipRecipient[];
    /** Recipients list ke upar ka heading. */
    title?: string;
    /** Recipients ki jagah label + text wale sections dikhane ke liye. */
    sections?: TooltipSection[];
    /** Trigger ka apna text. Na do to "+N" dikhega. */
    trigger?: ReactNode;
    /** Extra class for the trigger, so each page can style it. */
    className?: string;
    /** Extra class for the tooltip box. */
    tooltipClassName?: string;
    /** "gradient" has a blue glow at the bottom, "dark" is plain. */
    variant?: 'gradient' | 'dark';
    /** Hover delay (ms) before the tooltip opens. Default 0 = open at once. */
    openDelay?: number;
    /** Ancestor selector to align the tooltip to (full width, flush below). */
    anchorSelector?: string;
    /**
     * Apna HTML. Dene par tooltip ke andar default list/sections ki jagah ye dikhega.
     * Trigger "+N" hi rahega.
     */
    children?: ReactNode;
};

/**
 * Hover / focus / tap par khulne wala tooltip.
 * - recipients=[...]  -> "+N" aur recipients ki list
 * - sections=[...]    -> apna trigger text aur label + text sections
 */
const RecipientsTooltip = ({
    recipients = [],
    title = 'Other recipients',
    sections = [],
    trigger,
    className = '',
    tooltipClassName = '',
    variant = 'gradient',
    openDelay = 0,
    anchorSelector,
    children,
}: RecipientsTooltipProps) => {
    // Kuch dikhane ko na ho (recipients khali, na sections, na apna trigger) to kuch render mat karo.
    if (recipients.length === 0 && sections.length === 0 && !trigger) return null;

    const triggerNode = trigger ?? `+${recipients.length}`;
    const ariaLabel = trigger
        ? undefined
        : `${recipients.length} more recipient${recipients.length === 1 ? '' : 's'}`;

    return (
        <Tooltip
            trigger={triggerNode}
            triggerAs={trigger ? 'span' : 'button'}
            variant={variant}
            className={className}
            tooltipClassName={tooltipClassName}
            ariaLabel={ariaLabel}
            openDelay={openDelay}
            anchorSelector={anchorSelector}
        >
            {children}

            {!children && sections.map((section) => (
                <div key={section.label} className="detail-tip-section">
                    <span className="detail-tip-badge">
                        {section.icon && <span className="detail-tip-badge-icon">{section.icon}</span>}
                        {section.label}
                    </span>
                    <p className="detail-tip-text">{section.text}</p>
                </div>
            ))}

            {!children && recipients.length > 0 && (
                <>
                    <span className="detail-tip-recipients-label">{`${title} (${recipients.length})`}</span>
                    <ul className="detail-tip-recipients-list">
                        {recipients.map((recipient, index) => {
                            const name = recipient.name && recipient.name !== recipient.email ? recipient.name : '';
                            return (
                                <li key={`${recipient.email}-${index}`} className="detail-tip-recipients-item">
                                    {name && <span className="detail-tip-recipients-name">{name}</span>}
                                    <span className="detail-tip-recipients-email">{recipient.email || recipient.name}</span>
                                </li>
                            );
                        })}
                    </ul>
                </>
            )}
        </Tooltip>
    );
};

export default RecipientsTooltip;