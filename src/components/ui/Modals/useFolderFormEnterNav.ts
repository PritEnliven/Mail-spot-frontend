import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type Ref } from "react";

type SelectHandle = { focus: () => void };

/**
 * Keyboard path for the create/edit folder menus:
 * Enter moves to the next field, opens it when that field is a dropdown,
 * and presses Save on the last field. Arrow keys stay with the open menu.
 */
export function useFolderFormEnterNav(dropdownCount: number, options?: { trailingText?: boolean }) {
    const hasTrailingText = Boolean(options?.trailingText);
    const nameRef = useRef<HTMLInputElement>(null);
    const promptRef = useRef<HTMLTextAreaElement>(null);
    const saveRef = useRef<HTMLButtonElement>(null);
    const selectRefs = useRef<(SelectHandle | null)[]>([]);
    const selectRefCallbacks = useRef<Array<(node: SelectHandle | null) => void>>([]);
    const openIndexRef = useRef<number | null>(null);
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    const setOpen = useCallback((index: number | null) => {
        openIndexRef.current = index;
        setOpenIndex(index);
    }, []);

    useLayoutEffect(() => {
        const focusName = () => nameRef.current?.focus();
        focusName();
        const frame = window.requestAnimationFrame(focusName);
        const timer = window.setTimeout(focusName, 60);
        return () => {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(timer);
        };
    }, []);

    const focusDropdown = useCallback((index: number) => {
        setOpen(index);
        window.setTimeout(() => {
            selectRefs.current[index]?.focus();
        }, 0);
    }, [setOpen]);

    const focusPrompt = useCallback(() => {
        setOpen(null);
        window.setTimeout(() => {
            promptRef.current?.focus();
        }, 0);
    }, [setOpen]);

    const pressSave = useCallback(() => {
        setOpen(null);
        window.setTimeout(() => {
            saveRef.current?.click();
        }, 0);
    }, [setOpen]);

    const advanceAfterSelect = useCallback((index: number) => {
        const isLastSelect = index === dropdownCount - 1;
        if (isLastSelect && hasTrailingText) focusPrompt();
        else if (isLastSelect) pressSave();
        else focusDropdown(index + 1);
    }, [dropdownCount, focusDropdown, focusPrompt, hasTrailingText, pressSave]);

    const onNameKeyDown = useCallback((event: ReactKeyboardEvent<HTMLInputElement>) => {
        if (event.key !== "Enter" || event.repeat) return;
        event.preventDefault();
        if (dropdownCount === 0) {
            pressSave();
            return;
        }
        focusDropdown(0);
    }, [dropdownCount, focusDropdown, pressSave]);

    const onSelectKeyDown = useCallback((index: number) => (event: ReactKeyboardEvent) => {
        if (event.key !== "Enter" || event.repeat) return;
        const menuOpen = openIndexRef.current === index;

        if (!menuOpen) {
            event.preventDefault();
            advanceAfterSelect(index);
            return;
        }

        // Leave the key alone so the highlighted option is chosen, then move on.
        window.setTimeout(() => advanceAfterSelect(index), 0);
    }, [advanceAfterSelect]);

    const onPromptKeyDown = useCallback((event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key !== "Enter" || event.repeat || event.shiftKey) return;
        event.preventDefault();
        pressSave();
    }, [pressSave]);

    const selectProps = useCallback((index: number) => {
        if (!selectRefCallbacks.current[index]) {
            selectRefCallbacks.current[index] = (node) => {
                selectRefs.current[index] = node;
            };
        }

        return {
            selectRef: selectRefCallbacks.current[index] as Ref<SelectHandle>,
            menuIsOpen: openIndex === index,
            onMenuOpen: () => setOpen(index),
            onMenuClose: () => {
                if (openIndexRef.current === index) setOpen(null);
            },
            onKeyDown: onSelectKeyDown(index),
        };
    }, [onSelectKeyDown, openIndex, setOpen]);

    return { nameRef, promptRef, saveRef, onNameKeyDown, onPromptKeyDown, selectProps };
}
