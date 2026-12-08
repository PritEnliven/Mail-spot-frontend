const ACTION_FOCUS_CLASS = 'is-keyboard-focus';
const ACTION_ATTR = 'data-email-detail-action';

/** Survives React re-renders that recreate the action anchors. */
let focusedActionKey: string | null = null;
/** Which email's action bar owns the hover (bar element id), for thread Up/Down travel. */
let focusedBarId: string | null = null;

/** EmailDetail registers this so End can expand the first (root) thread message. */
let openFirstThreadEmailHandler: (() => boolean) | null = null;

export const registerOpenFirstThreadEmailHandler = (
    handler: (() => boolean) | null
) => {
    openFirstThreadEmailHandler = handler;
};

/** Expand the first/root email in a thread. Returns false when not a thread. */
export const requestOpenFirstThreadEmailForKeyboard = (): boolean => {
    return openFirstThreadEmailHandler?.() ?? false;
};

const isElementVisible = (el: HTMLElement | null | undefined) => {
    if (!el) return false;
    if (el.classList.contains('d-none')) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const li = el.closest('li');
    if (li) {
        if (li.classList.contains('d-none')) return false;
        const liStyle = window.getComputedStyle(li);
        if (liStyle.display === 'none' || liStyle.visibility === 'hidden') return false;
    }
    return el.getClientRects().length > 0;
};

const ACTION_ORDER = ['reply', 'replyAll', 'forward', 'more'] as const;

const pickActionControls = (root: ParentNode): HTMLElement[] => {
    const found = new Map<string, HTMLElement>();

    root.querySelectorAll<HTMLElement>(`[${ACTION_ATTR}]`).forEach((el) => {
        if (!isElementVisible(el)) return;
        if (el.closest('.dropdown-menu')) return;
        const key = el.getAttribute(ACTION_ATTR) || '';
        if (!key || found.has(key)) return;
        found.set(key, el);
    });

    if (found.size === 0) {
        root.querySelectorAll<HTMLElement>(
            '.application-btn-multi a.hover-link, .application-btn-multi button.hover-link, .application-btn-multi .dropdown-toggle'
        ).forEach((el, index) => {
            if (!isElementVisible(el)) return;
            if (el.closest('.dropdown-menu')) return;
            const key = ACTION_ORDER[index] || `action-${index}`;
            if (!found.has(key)) found.set(key, el);
        });
    }

    const ordered: HTMLElement[] = [];
    for (const key of ACTION_ORDER) {
        const el = found.get(key);
        if (el) ordered.push(el);
    }
    found.forEach((el, key) => {
        if (!(ACTION_ORDER as readonly string[]).includes(key)) ordered.push(el);
    });
    return ordered;
};

/** Visible Reply / Reply All / Forward / More controls in the open email detail. */
export const getEmailDetailActionButtons = (): HTMLElement[] => {
    const section = document.querySelector<HTMLElement>('.email-detail-section');
    if (!section) return [];

    // Up/Down moved the hover to a specific email's bar — keep using that bar.
    if (focusedBarId) {
        const bar = section.querySelector<HTMLElement>(`[id="${focusedBarId}"]`);
        if (bar && isElementVisible(bar)) {
            const buttons = pickActionControls(bar);
            if (buttons.length > 0) return buttons;
        }
    }

    const header = section.querySelector<HTMLElement>('#emailActionsBtn');
    if (header && isElementVisible(header)) {
        const buttons = pickActionControls(header);
        if (buttons.length > 0) return buttons;
    }

    const threadBars = Array.from(
        section.querySelectorAll<HTMLElement>('.thread-email .application-btn-multi')
    ).filter(isElementVisible);
    for (let i = threadBars.length - 1; i >= 0; i -= 1) {
        const buttons = pickActionControls(threadBars[i]);
        if (buttons.length > 0) return buttons;
    }

    const bottom = section.querySelector<HTMLElement>('#replyForwardActionButtons');
    if (bottom && isElementVisible(bottom)) {
        const buttons = pickActionControls(bottom);
        if (buttons.length > 0) return buttons;
    }

    return pickActionControls(section);
};

export const clearEmailDetailActionKeyboardFocus = () => {
    focusedActionKey = null;
    focusedBarId = null;
    document
        .querySelectorAll<HTMLElement>(`.application-btn-multi .${ACTION_FOCUS_CLASS}`)
        .forEach((el) => el.classList.remove(ACTION_FOCUS_CLASS));
};

export const getFocusedEmailDetailActionButton = (): HTMLElement | null => {
    return document.querySelector<HTMLElement>(
        `.email-detail-section .application-btn-multi .${ACTION_FOCUS_CLASS}`
    );
};

export const isEmailDetailActionKeyboardActive = () =>
    Boolean(focusedActionKey || getFocusedEmailDetailActionButton());

const applyFocusToButton = (button: HTMLElement) => {
    document
        .querySelectorAll<HTMLElement>(`.application-btn-multi .${ACTION_FOCUS_CLASS}`)
        .forEach((el) => el.classList.remove(ACTION_FOCUS_CLASS));
    focusedActionKey = button.getAttribute(ACTION_ATTR);
    focusedBarId = button.closest<HTMLElement>('.application-btn-multi')?.id || null;
    button.classList.add(ACTION_FOCUS_CLASS);
    button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
};

/** Re-apply stored focus after React recreates the action nodes. */
export const reapplyEmailDetailActionFocus = (): boolean => {
    if (!focusedActionKey) return false;
    const buttons = getEmailDetailActionButtons();
    if (buttons.length === 0) return false;

    const match =
        buttons.find((btn) => btn.getAttribute(ACTION_ATTR) === focusedActionKey) ||
        buttons[0];
    applyFocusToButton(match);
    return true;
};

/** Focus Reply (or keep current) without advancing. Safe to call after React re-renders. */
export const ensureEmailDetailActionFocus = (): boolean => {
    const buttons = getEmailDetailActionButtons();
    if (buttons.length === 0) return false;

    if (focusedActionKey) {
        return reapplyEmailDetailActionFocus();
    }

    const current = getFocusedEmailDetailActionButton();
    if (current && buttons.includes(current)) {
        focusedActionKey = current.getAttribute(ACTION_ATTR);
        return true;
    }

    applyFocusToButton(buttons[0]);
    return true;
};

/**
 * Focus the first action, or advance to the next (Reply → Reply All → Forward → More).
 * Returns true when a button was focused.
 */
export const focusNextEmailDetailAction = (): boolean => {
    const buttons = getEmailDetailActionButtons();
    if (buttons.length === 0) return false;

    let currentIndex = -1;
    if (focusedActionKey) {
        currentIndex = buttons.findIndex(
            (btn) => btn.getAttribute(ACTION_ATTR) === focusedActionKey
        );
    }
    if (currentIndex < 0) {
        const current = getFocusedEmailDetailActionButton();
        currentIndex = current ? buttons.indexOf(current) : -1;
    }

    const nextIndex =
        currentIndex < 0 ? 0 : Math.min(currentIndex + 1, buttons.length - 1);

    applyFocusToButton(buttons[nextIndex]);
    return true;
};

/**
 * One entry per email in the open detail, top to bottom:
 * root header bar (or standalone bottom bar), then each thread reply.
 * `bar` is null for a collapsed thread reply — `item` is clicked to expand it.
 */
interface ActionBarSlot {
    bar: HTMLElement | null;
    item: HTMLElement | null;
}

const getActionBarSlots = (): ActionBarSlot[] => {
    const section = document.querySelector<HTMLElement>('.email-detail-section');
    if (!section) return [];

    const slots: ActionBarSlot[] = [];
    const usable = (bar: HTMLElement | null) =>
        bar && isElementVisible(bar) && pickActionControls(bar).length > 0 ? bar : null;

    const header = usable(section.querySelector<HTMLElement>('#emailActionsBtn'));
    if (header) slots.push({ bar: header, item: null });

    const bottom = usable(section.querySelector<HTMLElement>('#replyForwardActionButtons'));
    if (bottom) slots.push({ bar: bottom, item: null });

    section
        .querySelectorAll<HTMLElement>('#threadEmailsSection .accordion-item[id^="thread-"]')
        .forEach((item) => {
            if (!isElementVisible(item)) return;
            slots.push({
                bar: usable(item.querySelector<HTMLElement>('.application-btn-multi')),
                item,
            });
        });

    return slots;
};

const focusFirstActionInBar = (bar: HTMLElement): boolean => {
    const buttons = pickActionControls(bar);
    if (buttons.length === 0) return false;
    applyFocusToButton(buttons[0]);
    return true;
};

/**
 * Down / Up while on an email's action buttons → the first button (Reply) of the
 * next / previous email in the thread. Collapsed replies are expanded.
 * Returns true when the key was handled (including staying put at the ends).
 */
export const moveEmailDetailActionBar = (direction: 1 | -1): boolean => {
    const slots = getActionBarSlots();
    if (slots.length === 0) return false;

    const focused = getFocusedEmailDetailActionButton();
    const currentBar =
        focused?.closest<HTMLElement>('.application-btn-multi') ||
        (focusedBarId ? document.getElementById(focusedBarId) : null);
    const currentIndex = slots.findIndex((slot) => slot.bar && slot.bar === currentBar);
    if (currentIndex < 0) return false;

    const targetIndex = currentIndex + direction;
    if (targetIndex < 0 || targetIndex >= slots.length) return true; // stay on first / last

    const target = slots[targetIndex];
    if (target.bar) return focusFirstActionInBar(target.bar);

    // Collapsed reply: expand it, then hover its buttons once React renders them.
    const item = target.item;
    if (!item) return true;
    item.querySelector<HTMLElement>('.accordion-header [role="button"]')?.click();

    const tryFocus = (attempt: number) => {
        const bar = item.isConnected
            ? item.querySelector<HTMLElement>('.application-btn-multi')
            : null;
        if (bar && isElementVisible(bar) && focusFirstActionInBar(bar)) return;
        if (attempt >= 12) return;
        window.setTimeout(() => tryFocus(attempt + 1), 40);
    };
    window.setTimeout(() => tryFocus(0), 0);
    return true;
};

/**
 * Left on the action buttons: Forward → Reply All → Reply.
 * Returns false when already on the first button (caller then leaves the actions).
 */
export const focusPrevEmailDetailAction = (): boolean => {
    const buttons = getEmailDetailActionButtons();
    if (buttons.length === 0) return false;

    let currentIndex = -1;
    if (focusedActionKey) {
        currentIndex = buttons.findIndex(
            (btn) => btn.getAttribute(ACTION_ATTR) === focusedActionKey
        );
    }
    if (currentIndex < 0) {
        const current = getFocusedEmailDetailActionButton();
        currentIndex = current ? buttons.indexOf(current) : -1;
    }
    if (currentIndex <= 0) return false;

    applyFocusToButton(buttons[currentIndex - 1]);
    return true;
};

export const activateFocusedEmailDetailAction = (): boolean => {
    const focused = getFocusedEmailDetailActionButton();
    if (!focused) return false;
    focused.click();
    return true;
};
