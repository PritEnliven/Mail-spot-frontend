// import RecipientsTooltip from '@components/layout/RecipientsTooltip';
// import { adminGetRule } from '@services/adminService/adminRuleService';
// import { useEffect, useState } from 'react';
// import { apiErrorMessage, isSuccess, readRule, type AdminRule, type RuleMembers } from './ruleModel';

// /**
//  * Cells shared by the Rule table and the Rule violations group headers,
//  * so both show a rule the same way (same tooltip, same "+N" popover).
//  */

// // Full member lists fetched for "+N" popovers, kept until the list reloads.
// const membersCache = new Map<string, RuleMembers>();

// export const clearRuleMembersCache = () => membersCache.clear();

// /** Lists every member; mounted only while the "+N" popover is open. */
// const MembersPopoverContent = ({ ruleId }: { ruleId: string }) => {
//     const [members, setMembers] = useState<RuleMembers | undefined>(membersCache.get(ruleId));
//     const [error, setError] = useState('');

//     useEffect(() => {
//         if (members) return;
//         let cancelled = false;
//         adminGetRule(ruleId).then((response) => {
//             if (cancelled) return;
//             const rule = isSuccess(response) ? readRule(response) : null;
//             if (!rule) {
//                 setError(apiErrorMessage(response, 'Members could not be loaded.'));
//                 return;
//             }
//             membersCache.set(ruleId, rule.members);
//             setMembers(rule.members);
//         });
//         return () => {
//             cancelled = true;
//         };
//         // Fetch once per open.
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [ruleId]);

//     if (error) return <p className="admin-rule-members-pop__status">{error}</p>;
//     if (!members) return <p className="admin-rule-members-pop__status">Loading members…</p>;

//     return (
//         <div className="admin-rule-members-pop">
//             {members.users.length > 0 && (
//                 <>
//                     <span className="detail-tip-recipients-label">{`Users (${members.users.length})`}</span>
//                     <ul className="detail-tip-admin-outside-list">
//                         {members.users.map((user) => (
//                             <li key={user.id} className="detail-tip-admin-outside-item">
//                                 {user.name && user.name !== user.email && (
//                                     <span className="detail-tip-admin-outside-name">{user.name}</span>
//                                 )}
//                                 <span className="detail-tip-admin-outside-email">{user.email || user.name}</span>
//                             </li>
//                         ))}
//                     </ul>
//                 </>
//             )}
//             {members.groups.length > 0 && (
//                 <>
//                     <span className="detail-tip-recipients-label">{`Groups (${members.groups.length})`}</span>
//                     <ul className="detail-tip-admin-outside-list">
//                         {members.groups.map((group) => (
//                             <li key={group.id} className="detail-tip-admin-outside-item">
//                                 <span className="detail-tip-admin-outside-name">{group.name}</span>
//                                 <span className="detail-tip-admin-outside-email">
//                                     {`${group.memberCount} member${group.memberCount === 1 ? '' : 's'}`}
//                                 </span>
//                             </li>
//                         ))}
//                     </ul>
//                 </>
//             )}
//         </div>
//     );
// };

// export const RuleMembersCell = ({ rule }: { rule: AdminRule }) => {
//     const { members } = rule;
//     if (members.appliesToAll || rule.isDefault) return <span className="admin-rule-members__first">All members</span>;
//     const first = members.users[0]?.name || members.groups[0]?.name || '';
//     const extra = Math.max(0, members.total - 1);
//     if (!first) return <span className="admin-rule-muted">–</span>;
//     return (
//         <span className="admin-rule-members">
//             <span className="admin-rule-members__first" title={first}>{first}</span>
//             {extra > 0 && (
//                 <RecipientsTooltip
//                     trigger={`+${extra}`}
//                     variant="dark"
//                     className="admin-rule-members__more"
//                     tooltipClassName="external-mail-tip admin-rule-members-tip"
//                 >
//                     <MembersPopoverContent ruleId={rule.id} />
//                 </RecipientsTooltip>
//             )}
//         </span>
//     );
// };

// export const RuleNameCell = ({ rule, onOpen }: { rule: AdminRule; onOpen?: () => void }) => (
//     <span className="admin-rule-name">
//         {onOpen ? (
//             <button type="button" className="admin-rule-name__text" title={rule.name} onClick={onOpen}>
//                 {rule.name}
//             </button>
//         ) : (
//             <span className="admin-rule-name__text" title={rule.name}>{rule.name}</span>
//         )}
//         {rule.isDefault && <span className="admin-rule-badge">Default</span>}
//     </span>
// );

// const intentText = (rule: AdminRule) =>
//     rule.intentStatus === 'pending' ? 'Detecting intent…' : rule.detectedIntent || '–';

// const ruleTooltipSections = (rule: AdminRule) => [
//     { label: 'Rule', text: rule.rule || '–' },
//     ...(rule.intentStatus !== 'failed'
//         ? [{ label: 'Detected intent', icon: <span aria-hidden="true">✦</span>, text: intentText(rule) }]
//         : []),
// ];

// const FailedIntent = ({ onRetry, retrying }: { onRetry?: () => void; retrying?: boolean }) => (
//     <span className="admin-rule-cell__intent admin-rule-cell__intent--failed">
//         <span className="admin-rule-sparkle" aria-hidden="true">✦</span>
//         Couldn't detect intent
//         {onRetry && (
//             <>
//                 {' · '}
//                 <button type="button" className="admin-rule-link-btn" onClick={onRetry} disabled={retrying}>
//                     {retrying ? 'Retrying…' : 'Retry'}
//                 </button>
//             </>
//         )}
//     </span>
// );

// /** Rule text over its detected intent, with the dark tooltip on hover. */
// export const RuleIntentCell = ({
//     rule,
//     onRetry,
//     retrying,
// }: {
//     rule: AdminRule;
//     onRetry?: () => void;
//     retrying?: boolean;
// }) => {
//     const failed = rule.intentStatus === 'failed';
//     const lines = (
//         <span className="admin-rule-cell">
//             <span className="admin-rule-cell__rule">{rule.rule || '–'}</span>
//             {!failed && (
//                 <span className="admin-rule-cell__intent">
//                     <span className="admin-rule-sparkle" aria-hidden="true">✦</span>
//                     <span className="admin-rule-cell__intent-text">{intentText(rule)}</span>
//                 </span>
//             )}
//         </span>
//     );
//     return (
//         <>
//             <RecipientsTooltip
//                 trigger={lines}
//                 variant="gradient"
//                 className="admin-rule-cell-trigger"
//                 tooltipClassName="external-mail-tip admin-rule-tip"
//                 sections={ruleTooltipSections(rule)}
//             />
//             {failed && <FailedIntent onRetry={onRetry} retrying={retrying} />}
//         </>
//     );
// };

// /** One-line variants for the violation group header: Rule and Detected intent in separate columns. */
// export const RuleTextCell = ({ rule }: { rule: AdminRule }) => (
//     <RecipientsTooltip
//         trigger={<span className="admin-rule-cell__rule admin-rule-ellipsis">{rule.rule || '–'}</span>}
//         variant="gradient"
//         className="admin-rule-cell-trigger"
//         tooltipClassName="external-mail-tip admin-rule-tip"
//         sections={ruleTooltipSections(rule)}
//     />
// );

// export const RuleIntentOnlyCell = ({ rule }: { rule: AdminRule }) => {
//     if (rule.intentStatus === 'failed') return <FailedIntent />;
//     return (
//         <RecipientsTooltip
//             trigger={(
//                 <span className="admin-rule-cell__intent">
//                     <span className="admin-rule-sparkle" aria-hidden="true">✦</span>
//                     <span className="admin-rule-cell__intent-text">{intentText(rule)}</span>
//                 </span>
//             )}
//             variant="gradient"
//             className="admin-rule-cell-trigger"
//             tooltipClassName="external-mail-tip admin-rule-tip"
//             sections={ruleTooltipSections(rule)}
//         />
//     );
// };



import RecipientsTooltip from '@components/layout/RecipientsTooltip';
import { adminGetRule } from '@services/adminService/adminRuleService';
import { useEffect, useState } from 'react';
import { apiErrorMessage, isSuccess, readRule, type AdminRule, type RuleMembers } from './ruleModel';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import ruleStarIcon from "@images/rule-star-icon.svg";
import ruleStarBlueIcon from "@images/rule-star-blue-icon.svg";


/**
 * Cells shared by the Rule table and the Rule violations group headers,
 * so both show a rule the same way (same tooltip, same "+N" popover).
 */

// Full member lists fetched for "+N" popovers, kept until the list reloads.
const membersCache = new Map<string, RuleMembers>();

export const clearRuleMembersCache = () => membersCache.clear();

/** Lists every member; mounted only while the "+N" popover is open. */
const MembersPopoverContent = ({ ruleId }: { ruleId: string }) => {
    const [members, setMembers] = useState<RuleMembers | undefined>(membersCache.get(ruleId));
    const [error, setError] = useState('');

    useEffect(() => {
        if (members) return;
        let cancelled = false;
        adminGetRule(ruleId).then((response) => {
            if (cancelled) return;
            const rule = isSuccess(response) ? readRule(response) : null;
            if (!rule) {
                setError(apiErrorMessage(response, 'Members could not be loaded.'));
                return;
            }
            membersCache.set(ruleId, rule.members);
            setMembers(rule.members);
        });
        return () => {
            cancelled = true;
        };
        // Fetch once per open.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ruleId]);

    if (error) return <p className="admin-rule-members-pop-status">{error}</p>;
    if (!members) return <p className="admin-rule-members-pop-status">Loading members…</p>;

    return (
        <div className="admin-rule-members-pop">
            {members.users.length > 0 && (
                <>
                    <span className="detail-tip-recipients-label">{`Users (${members.users.length})`}</span>
                    <ul className="detail-tip-admin-outside-list">
                        {members.users.map((user) => (
                            <li key={user.id} className="detail-tip-admin-outside-item">
                                {user.name && user.name !== user.email && (
                                    <span className="detail-tip-admin-outside-name">{user.name}</span>
                                )}
                                <span className="detail-tip-admin-outside-email">{user.email || user.name}</span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
            {members.groups.length > 0 && (
                <>
                    <span className="detail-tip-recipients-label">{`Groups (${members.groups.length})`}</span>
                    <ul className="detail-tip-admin-outside-list">
                        {members.groups.map((group) => (
                            <li key={group.id} className="detail-tip-admin-outside-item">
                                <span className="detail-tip-admin-outside-name">{group.name}</span>
                                <span className="detail-tip-admin-outside-email">
                                    {`${group.memberCount} member${group.memberCount === 1 ? '' : 's'}`}
                                </span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
};

export const RuleMembersCell = ({ rule }: { rule: AdminRule }) => {
    const { members } = rule;
    if (members.appliesToAll || rule.isDefault) return <span className="admin-rule-members-first">All members</span>;
    const first = members.users[0]?.name || members.groups[0]?.name || '';
    const extra = Math.max(0, members.total - 1);
    if (!first) return <span className="admin-rule-muted">–</span>;
    return (
        <span className="admin-rule-members">
            <span className="admin-rule-members-first" title={first}>{first}</span>
            {extra > 0 && (
                <RecipientsTooltip
                    trigger={`+${extra}`}
                    variant="dark"
                    className="admin-rule-members-more"
                    tooltipClassName="external-mail-tip admin-rule-members-tip"
                >
                    <MembersPopoverContent ruleId={rule.id} />
                </RecipientsTooltip>
            )}
        </span>
    );
};

export const RuleNameCell = ({ rule, onOpen }: { rule: AdminRule; onOpen?: () => void }) => (
    <span className="admin-rule-name">
        {onOpen ? (
            <button type="button" className="admin-rule-name-text" title={rule.name} onClick={onOpen}>
                {rule.name}
            </button>
        ) : (
            <span className="admin-rule-name-text" title={rule.name}>{rule.name}</span>
        )}
        {rule.isDefault && <span className="admin-rule-badge">Default</span>}
    </span>
);

const intentText = (rule: AdminRule) =>
    rule.intentStatus === 'pending' ? 'Detecting intent…' : rule.detectedIntent || '–';

const ruleOnlyTooltipSections = (rule: AdminRule) => [
    { label: 'Rule', text: rule.rule || '–' },
];

const intentOnlyTooltipSections = (rule: AdminRule) => [
    ...(rule.intentStatus !== 'failed'
        ? [{ label: 'Detected intent', icon: <span aria-hidden="true">
            <InteractiveIcon
                defaultIcon={ruleStarIcon}                            
                activeIcon=""
                isActive={false}
                alt=""
                className="interactive-icon hover-image admin-icon"
                renderAs="img"
            />
        </span>, text: intentText(rule) }]
        : []),
];

/** Rule + intent together, for the combined cell that shows both lines. */
const ruleTooltipSections = (rule: AdminRule) => [
    ...ruleOnlyTooltipSections(rule),
    ...intentOnlyTooltipSections(rule),
];

const FailedIntent = ({ onRetry, retrying }: { onRetry?: () => void; retrying?: boolean }) => (
    <span className="admin-rule-cell-intent admin-rule-cell-intent-failed">
        <span className="admin-rule-sparkle" aria-hidden="true">
            <InteractiveIcon
                defaultIcon={ruleStarBlueIcon}                            
                activeIcon=""
                isActive={false}
                alt=""
                className="interactive-icon hover-image admin-icon"
                renderAs="img"
            />
        </span>
        Couldn't detect intent
        {onRetry && (
            <>
                {' · '}
                <button type="button" className="admin-rule-link-btn" onClick={onRetry} disabled={retrying}>
                    {retrying ? 'Retrying…' : 'Retry'}
                </button>
            </>
        )}
    </span>
);

/** Rule text over its detected intent, with the dark tooltip on hover. */
export const RuleIntentCell = ({
    rule,
    onRetry,
    retrying,
}: {
    rule: AdminRule;
    onRetry?: () => void;
    retrying?: boolean;
}) => {
    const failed = rule.intentStatus === 'failed';
    const lines = (
        <span className="admin-rule-cell">
            <span className="admin-rule-cell-rule">{rule.rule || '–'}</span>
            {!failed && (
                <span className="admin-rule-cell-intent">
                    <span className="admin-rule-sparkle" aria-hidden="true">
                        <InteractiveIcon
                            defaultIcon={ruleStarBlueIcon}                            
                            activeIcon=""
                            isActive={false}
                            alt=""
                            className="interactive-icon hover-image admin-icon"
                            renderAs="img"
        
                        />
                    </span>
                    <span className="admin-rule-cell-intent-text">{intentText(rule)}</span>
                </span>
            )}
        </span>
    );
    return (
        <>
            <RecipientsTooltip
                trigger={lines}
                variant="gradient"
                className="admin-rule-cell-trigger"
                tooltipClassName="external-mail-tip admin-rule-tip"
                sections={ruleTooltipSections(rule)}
            />
            {failed && <FailedIntent onRetry={onRetry} retrying={retrying} />}
        </>
    );
};

/** One-line variants for the violation group header: Rule and Detected intent in separate columns. */
export const RuleTextCell = ({ rule }: { rule: AdminRule }) => (
    <RecipientsTooltip
        trigger={<span className="admin-rule-cell-rule admin-rule-ellipsis">{rule.rule || '–'}</span>}
        variant="gradient"
        className="admin-rule-cell-trigger"
        tooltipClassName="external-mail-tip admin-rule-tip"
        sections={ruleOnlyTooltipSections(rule)}
    />
);

export const RuleIntentOnlyCell = ({ rule }: { rule: AdminRule }) => {
    if (rule.intentStatus === 'failed') return <FailedIntent />;
    return (
        <RecipientsTooltip
            trigger={(
                <span className="admin-rule-cell-intent">
                    <span className="admin-rule-sparkle" aria-hidden="true">
                        <InteractiveIcon
                            defaultIcon={ruleStarBlueIcon}                            
                            activeIcon=""
                            isActive={false}
                            alt=""
                            className="interactive-icon hover-image admin-icon"
                            renderAs="img"
        
                        />
                    </span>
                    <span className="admin-rule-cell-intent-text">{intentText(rule)}</span>
                </span>
            )}
            variant="gradient"
            className="admin-rule-cell-trigger"
            tooltipClassName="external-mail-tip admin-rule-tip"
            sections={intentOnlyTooltipSections(rule)}
        />
    );
};