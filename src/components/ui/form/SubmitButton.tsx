import { useState, type Ref } from 'react';
import LoadingButton from './LoadingButton';

interface SubmitButtonProps {
    children: React.ReactNode;
    onClick: () => Promise<void> | void;
    className?: string;
    loading?: boolean;
    type?: 'button' | 'submit';
    buttonRef?: Ref<HTMLButtonElement>;
}

/** Primary action button that shows the spinner while its async onClick runs. */
function SubmitButton({ children, onClick, className = '', loading: propLoading = false, type = 'button', buttonRef }: SubmitButtonProps) {
    const [internalLoading, setInternalLoading] = useState(false);
    const isLoading = propLoading || internalLoading;

    const handleClick = async () => {
        try {
            setInternalLoading(true);
            await onClick(); // Supports async actions
        } finally {
            setInternalLoading(false);
        }
    };

    return (
        <LoadingButton
            buttonRef={buttonRef}
            type={type}
            className={className}
            loading={isLoading}
            onClick={handleClick}
        >
            {children}
        </LoadingButton>
    );
}

export default SubmitButton;
