import React, { useEffect, useRef, useState } from "react";


interface InteractiveIconProps {
    defaultIcon: string;
    hoverIcon?: string;
    activeIcon?: string;
    isActive?: boolean;
    alt?: string;
    className?: string;
    onClick?: () => void;
    renderAs?: "img" | "a";
    tooltip?: string;
    customStyle?: React.CSSProperties;
}

const InteractiveIcon = ({
    defaultIcon,
    hoverIcon,
    activeIcon,
    isActive = false,
    alt = "",
    className = "",
    onClick,
    renderAs = "img",
    tooltip = "",
    customStyle = {}
}: InteractiveIconProps) => {
    const [isHovered, setIsHovered] = useState(false);
    const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);
    const iconRef = useRef<HTMLImageElement | HTMLAnchorElement | null>(null);

    useEffect(() => {
        const node = iconRef.current;
        if (!node) return;

        const focusable = node.closest<HTMLElement>(
            'a, button, [role="button"], .dropdown-toggle'
        );
        if (!focusable) return;

        const sync = () => {
            setIsKeyboardFocused(focusable.classList.contains('is-keyboard-focus'));
        };

        sync();
        const observer = new MutationObserver(sync);
        observer.observe(focusable, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    const resolveIcon = () => {
        if (isActive && activeIcon) return activeIcon;
        if ((isHovered || isKeyboardFocused) && hoverIcon) return hoverIcon;
        return defaultIcon;
    };

    const Component = renderAs;

    return (
        <Component
            ref={iconRef as any}
            src={resolveIcon()}
            alt={alt}
            data-hover-icon={hoverIcon}
            className={className}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={onClick}
            style={{ cursor: "pointer", ...customStyle }}
            {...(tooltip
                ? {
                    "data-tooltip-id": "my-tooltip",
                    "data-tooltip-content": tooltip,
                    "data-tooltip-place": "top"
                }
                : {})
            }
        />
    );
};

export default InteractiveIcon;
