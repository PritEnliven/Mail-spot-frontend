import BaseModal from '@components/ui/BaseModal';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
import closeIcon from '@images/close-icon.svg';
import closeIconHover from '@images/close-icon-hover.svg';
import { useState } from 'react';

const RULE_PROMPT_MAX = 2000;

interface ApplyGroupRuleModalProps {
    groupName: string;
    initialPrompt: string;
    applying: boolean;
    onClose: () => void;
    onApply: (prompt: string) => void;
}

const ApplyGroupRuleModal = ({ groupName, initialPrompt, applying, onClose, onApply }: ApplyGroupRuleModalProps) => {
    const [prompt, setPrompt] = useState(initialPrompt.slice(0, RULE_PROMPT_MAX));

    return (
        <BaseModal
            isOpen
            onClose={onClose}
            zIndex={1070}
            closeOnBackdrop
            closeOnEsc
            draggable
            showBackdrop
            dragHandleSelector=".drag-handle"
            width="min(100vw, 560px)"
            maxWidth="95vw"
        >
            <div className="admin-group-rule-modal">
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content">
                        <div className="modal-header drag-handle">
                            <button type="button" className="expand-btn btn hover-link icon-hover-effect drag-handle-btn">
                                <InteractiveIcon
                                    defaultIcon={arrowPointingOutIcon}
                                    hoverIcon={arrowPointingOutIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="interactive-icon hover-image"
                                    renderAs="img"
                                    tooltip="Move"
                                />
                            </button>
                            <h5 className="modal-title modal-title-center">Apply rule to group</h5>
                            <button type="button" className="btn-close hover-link btn icon-hover-effect" onClick={onClose} aria-label="Close">
                                <InteractiveIcon
                                    defaultIcon={closeIcon}
                                    hoverIcon={closeIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="interactive-icon hover-image"
                                    renderAs="img"
                                    tooltip="Close"
                                />
                            </button>
                        </div>
                        <div className="modal-body admin-group-rule-modal__body">
                            <div className="admin-group-rule-form">
                                <p className="admin-standard-hours-modal__hint">
                                    Write the rule for {groupName}. It is checked against that group’s recent sent mail when you apply it.
                                </p>
                                <div className="form-group form-row">
                                    <label className="control-label" htmlFor="apply-group-rule">Rule</label>
                                    <div className="input-control">
                                        <textarea
                                            id="apply-group-rule"
                                            className="form-control admin-ai-rule-prompt admin-ai-rule-prompt--apply"
                                            rows={4}
                                            maxLength={RULE_PROMPT_MAX}
                                            placeholder="Example: Do not send customer account numbers or passwords."
                                            value={prompt}
                                            onChange={(event) => setPrompt(event.target.value.slice(0, RULE_PROMPT_MAX))}
                                        />
                                        <span className="admin-ai-rule-count">{prompt.length}/{RULE_PROMPT_MAX}</span>
                                    </div>
                                </div>
                                <div className="admin-group-rule-form__actions">
                                    <button type="button" className="btn-new" onClick={onClose} disabled={applying}>Cancel</button>
                                    <button
                                        type="button"
                                        className="btn-new btn-new-bg"
                                        onClick={() => onApply(prompt.trim())}
                                        disabled={applying || !prompt.trim()}
                                    >
                                        {applying ? 'Applying…' : 'Apply rule'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </BaseModal>
    );
};

export default ApplyGroupRuleModal;
