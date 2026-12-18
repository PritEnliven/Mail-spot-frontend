import { useEffect, useState } from 'react';
import RecipientsTooltip from '@components/layout/RecipientsTooltip';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import { getEmailSummary } from '@services/aiService/aiService';
import magicIcon from '@images/magic-text-icon.svg';
import magicIconHover from '@images/magic-text-icon-hover.svg';
import sparkleIcon from '@images/rule-star-icon.svg';

/** Session cache: the same message is not fetched again until reload. */
const summaryCache = new Map<string, string[]>();

/** Hover must last this long before the tooltip opens and the summary API is called. */
const OPEN_DELAY_MS = 1500;

type SummaryState = { points: string[] | null; error: string | null };

/**
 * Tooltip body. It mounts only while the tooltip is open,
 * so the summary is fetched on the first hover and then served from the cache.
 */
const SummaryBody = ({ messageId, boxName }: { messageId: string; boxName?: string }) => {
    const [state, setState] = useState<SummaryState>(() => ({
        points: summaryCache.get(messageId) ?? null,
        error: null,
    }));

    useEffect(() => {
        if (summaryCache.has(messageId)) return;
        let active = true;
        const payload: { messageId: string; boxName?: string } = { messageId };
        if (boxName?.trim()) payload.boxName = boxName.trim();

        // Mounted only once the tooltip has opened (after the hover delay), so call the API right away.
        getEmailSummary(payload).then((response) => {
            if (!active) return;
            const summary = Array.isArray(response?.data?.emailSummary)
                ? (response.data.emailSummary as string[])
                : null;
            if (!summary) {
                setState({ points: [], error: "Couldn't load summary" });
                return;
            }
            summaryCache.set(messageId, summary);
            setState({ points: summary, error: null });
        });
        return () => {
            active = false;
        };
    }, [messageId, boxName]);

    const { points, error } = state;

    return (
        <div className="mail-summary-tip">
            <div className="mail-summary-tip-title">
                <img src={sparkleIcon} alt="" width={20} height={20} aria-hidden="true" />
                <span>AI summary</span>
            </div>

            {!points && !error && (
                <div className="email-loader-container mail-summary-tip-loader" role="status" aria-label="Loading summary">
                    <div className="email-loader-dots">
                        <div className="email-loader-dot" />
                        <div className="email-loader-dot" />
                        <div className="email-loader-dot" />
                    </div>
                </div>
            )}

            {error && <p className="mail-summary-tip-empty">{error}</p>}

            {!error && points && points.length === 0 && (
                <p className="mail-summary-tip-empty">No summary available</p>
            )}

            {!error && points && points.length > 0 && (
                <ol className="mail-summary-tip-list">
                    {points.map((point, index) => (
                        <li key={`${index}-${point.slice(0, 24)}`}>{point}</li>
                    ))}
                </ol>
            )}
        </div>
    );
};

interface EmailSummaryTooltipProps {
    messageId: string;
    boxName?: string;
}

/** Sparkle icon in the mail row; hover / focus / tap shows the AI summary in the admin-style tooltip. */
const EmailSummaryTooltip = ({ messageId, boxName }: EmailSummaryTooltipProps) => (
    <RecipientsTooltip
        trigger={
            <InteractiveIcon
                defaultIcon={magicIcon}
                hoverIcon={magicIconHover}
                alt="AI summary"
                className="interactive-icon hover-image"
                renderAs="img"
            />
        }
        variant="gradient"
        className="mail-summary-tip-trigger"
        tooltipClassName="mail-summary-tip-box"
        openDelay={OPEN_DELAY_MS}
        anchorSelector=".mail-message-list"
    >
        <SummaryBody messageId={messageId} boxName={boxName} />
    </RecipientsTooltip>
);

export default EmailSummaryTooltip;
