import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from 'react';
import './LoadingButton.css';

export interface LoadingButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    loading?: boolean;
    /** Blue filled button (`btn-new-bg`). Pass false for the outline style. */
    primary?: boolean;
    buttonRef?: Ref<HTMLButtonElement>;
    children: ReactNode;
}

/**
 * Mailspot button with the inline spinner. While `loading`, the label is kept
 * (invisible) so the button keeps its width, and the spinner is drawn on top.
 * Clicks are ignored while loading, including form submits.
 */
export default function LoadingButton({
    loading = false,
    primary = true,
    children,
    className = '',
    type = 'button',
    onClick,
    buttonRef,
    ...props
}: LoadingButtonProps) {
    const classes = ['btn-new', primary && 'btn-new-bg', loading && 'is-loading', className]
        .filter(Boolean)
        .join(' ');

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
        if (loading) {
            event.preventDefault();
            return;
        }
        onClick?.(event);
    };

    return (
        <button
            ref={buttonRef}
            type={type}
            className={classes}
            aria-busy={loading}
            onClick={handleClick}
            {...props}
        >
            <span className="btn-new__label">{children}</span>

            <svg
                className="btn-new__spinner"
                width="28"
                height="28"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
            >
                <circle className="btn-new__track" cx="10" cy="10" r="8.5" strokeWidth="3" />
                <g className="btn-new__spin">
                    <circle
                        className="btn-new__arc"
                        cx="10"
                        cy="10"
                        r="8.5"
                        pathLength={100}
                        strokeWidth="3"
                        strokeLinecap="round"
                    />
                </g>
            </svg>
        </button>
    );
}
