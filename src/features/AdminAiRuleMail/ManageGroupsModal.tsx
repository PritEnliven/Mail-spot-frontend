import BaseModal from '@components/ui/BaseModal';
import LoadingButton from '@components/ui/form/LoadingButton';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import Select2Wrapper, { type MultiOption } from '@components/ui/form/Select2Wrapper';
import { showError, showSuccess } from '@components/ui/toast/toastNotification';
import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
import closeIcon from '@images/close-icon.svg';
import closeIconHover from '@images/close-icon-hover.svg';
import {
    adminCreateGroup,
    adminGetGroup,
    adminGetUserList,
    adminUpdateGroup,
} from '@services/adminService/adminService';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    apiErrorMessage,
    isSuccess,
    normalizePerson,
    readGroupDetail,
    type RulePerson,
} from './groupRuleModel';

interface ManageGroupsModalProps {
    onClose: () => void;
    onChanged?: (saved?: { id: string; rulePrompt?: string }) => void;
    startCreating?: boolean;
    initialGroupId?: string | null;
}

const SEARCH_DELAY_MS = 300;
const RULE_PROMPT_MAX = 2000;

const personKey = (person: RulePerson): string => (person.email || person.id).trim().toLowerCase();

const personOption = (person: RulePerson): MultiOption => ({
    value: person.email || person.id,
    label: person.name || person.email || 'User',
    name: person.name,
    email: person.email || undefined,
});

const ManageGroupsModal = ({ onClose, onChanged, startCreating = false, initialGroupId = null }: ManageGroupsModalProps) => {
    const [editingId, setEditingId] = useState<string | null>(startCreating ? null : initialGroupId);
    const [name, setName] = useState('');
    const [prompt, setPrompt] = useState('');
    const [includeFutureMembers, setIncludeFutureMembers] = useState(true);
    const [excludedUserIds, setExcludedUserIds] = useState<string[]>([]);
    const [members, setMembers] = useState<RulePerson[]>([]);
    const [pendingMemberIds, setPendingMemberIds] = useState<string[]>([]);
    const [memberQuery, setMemberQuery] = useState('');
    const [directory, setDirectory] = useState<RulePerson[]>([]);
    const [membersLoading, setMembersLoading] = useState(false);
    const peopleByKeyRef = useRef(new Map<string, RulePerson>());
    const [saving, setSaving] = useState(false);
    const registerPerson = (person: RulePerson) => {
        const emailKey = person.email.trim().toLowerCase();
        const idKey = person.id.trim().toLowerCase();
        if (emailKey) peopleByKeyRef.current.set(emailKey, person);
        if (idKey) peopleByKeyRef.current.set(idKey, person);
    };

    const memberSelectOptions = useMemo(() => {
        const merged = new Map<string, RulePerson>();
        [...members, ...directory].forEach((person) => {
            const key = personKey(person);
            if (!key) return;
            merged.set(key, person);
            registerPerson(person);
        });
        return Array.from(merged.values()).map(personOption);
    }, [members, directory]);

    const selectMembers = (values: string[]) => {
        const next: RulePerson[] = [];
        const seen = new Set<string>();
        values.forEach((value) => {
            const person = peopleByKeyRef.current.get(value.trim().toLowerCase());
            if (!person || seen.has(person.id)) return;
            seen.add(person.id);
            next.push(person);
        });
        setMembers(next);
        setPendingMemberIds([]);
    };

    useEffect(() => {
        if (!initialGroupId) return;
        let cancelled = false;
        setEditingId(initialGroupId);
        const loadDetail = async () => {
            try {
                const response = await adminGetGroup(initialGroupId);
                if (cancelled || !isSuccess(response)) return;
                const detail = readGroupDetail(response);
                if (!detail) return;
                setName(detail.name);
                setMembers(detail.members);
                const resolvedIds = new Set(detail.members.map((member) => member.id));
                setPendingMemberIds((detail.memberIds ?? []).filter((id) => !resolvedIds.has(id)));
                setPrompt(detail.rulePrompt.slice(0, RULE_PROMPT_MAX));
                const data = response?.data && typeof response.data === 'object' ? response.data : {};
                const rule = data.group?.rule || data.rule;
                const excluded = rule?.excludedUserIds ?? data.group?.excludedUserIds ?? data.excludedUserIds;
                setExcludedUserIds(Array.isArray(excluded) ? excluded.filter((id: unknown) => typeof id === 'string' && id) : []);
                const includeFuture = rule?.includeFutureMembers ?? data.group?.includeFutureMembers ?? data.includeFutureMembers;
                setIncludeFutureMembers(includeFuture !== false);
            } catch (error) {
                console.error('Failed to load group', error);
            }
        };
        loadDetail();
        return () => {
            cancelled = true;
        };
    }, [initialGroupId]);

    useEffect(() => {
        if (directory.length === 0) return;
        const byId = new Map(directory.map((person) => [person.id, person]));
        setMembers((current) => {
            let changed = false;
            const seen = new Set<string>();
            const hydrated = current.map((member) => {
                seen.add(member.id);
                const match = byId.get(member.id);
                if (match && (!member.email || member.name === 'User')) {
                    changed = true;
                    return match;
                }
                return member;
            });
            pendingMemberIds.forEach((id) => {
                if (seen.has(id)) return;
                const match = byId.get(id);
                if (match) {
                    seen.add(id);
                    hydrated.push(match);
                    changed = true;
                }
            });
            return changed ? hydrated : current;
        });
        if (pendingMemberIds.length > 0) {
            setPendingMemberIds((current) => current.filter((id) => !byId.has(id)));
        }
    }, [directory, pendingMemberIds]);

    useEffect(() => {
        const handle = setTimeout(async () => {
            const term = memberQuery.trim().toLowerCase();
            setMembersLoading(true);
            try {
                const response = await adminGetUserList({ page: 1, limit: 100, search: memberQuery.trim() || undefined });
                const rows = Array.isArray(response?.data)
                    ? response.data
                    : (response?.data?.users ?? response?.users ?? []);
                const people = (Array.isArray(rows) ? rows : [])
                    .map(normalizePerson)
                    .filter((person): person is RulePerson => !!person)
                    .filter((person) => {
                        if (!term) return true;
                        return person.name.toLowerCase().includes(term) || person.email.toLowerCase().includes(term);
                    });
                people.forEach(registerPerson);
                setDirectory(people);
            } catch (error) {
                console.error('Failed to search users', error);
                setDirectory([]);
            } finally {
                setMembersLoading(false);
            }
        }, SEARCH_DELAY_MS);
        return () => clearTimeout(handle);
    }, [memberQuery]);

    const saveGroup = async () => {
        const trimmed = name.trim();
        const rule = prompt.trim();
        if (!trimmed) {
            showError('Enter a group name.');
            return;
        }
        if (!editingId && !rule) {
            showError('Enter a rule for this group.');
            return;
        }
        setSaving(true);
        try {
            const memberIds = members.map((member) => member.id);
            const rulePrompt = rule.slice(0, RULE_PROMPT_MAX);
            const response = editingId
                ? await adminUpdateGroup(editingId, {
                    name: trimmed,
                    memberIds,
                    ...(rulePrompt ? {
                        prompt: rulePrompt,
                        includeFutureMembers,
                        excludedUserIds,
                    } : {}),
                })
                : await adminCreateGroup({
                    name: trimmed,
                    memberIds,
                    prompt: rulePrompt,
                    includeFutureMembers: true,
                    excludedUserIds: [],
                });
            if (!isSuccess(response)) {
                showError(apiErrorMessage(response, 'The group could not be saved.'));
                return;
            }
            showSuccess(editingId ? 'Group updated' : 'Group created');
            onChanged?.(editingId
                ? { id: editingId, ...(rulePrompt ? { rulePrompt } : {}) }
                : undefined);
            onClose();
        } catch (error) {
            console.error('Failed to save group', error);
            showError('The group could not be saved.');
        } finally {
            setSaving(false);
        }
    };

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
            width="min(100vw, 720px)"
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
                            <h5 className="modal-title modal-title-center">{editingId ? 'Edit group rule' : 'Groups'}</h5>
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
                                    <div className="form-group form-row">
                                        <label className="control-label" htmlFor="group-name">Name</label>
                                        <div className="input-control">
                                            <input
                                                id="group-name"
                                                className="form-control"
                                                value={name}
                                                maxLength={80}
                                                placeholder="Sales Team"
                                                onChange={(event) => setName(event.target.value)}
                                            />
                                        </div>
                                    </div>
                                    <div className="form-group form-row">
                                        <label className="control-label" htmlFor="group-rule">Rule</label>
                                        <div className="input-control">
                                            <textarea
                                                id="group-rule"
                                                className="form-control admin-ai-rule-prompt admin-ai-rule-prompt--apply"
                                                rows={4}
                                                maxLength={RULE_PROMPT_MAX}
                                                placeholder="Example: Do not send customer account numbers or passwords."
                                                value={prompt}
                                                onChange={(event) => setPrompt(event.target.value.slice(0, RULE_PROMPT_MAX))}
                                            />
                                            <span className="admin-ai-rule-count">{prompt.length}/{RULE_PROMPT_MAX}</span>
                                            {editingId && (
                                                <p className="admin-standard-hours-modal__hint">Leave this blank to keep the current rule.</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="form-group form-row select2-profile">
                                        <label className="control-label" htmlFor="group-members">Members</label>
                                        <div className="input-control">
                                            <Select2Wrapper
                                                value={members.map((member) => member.email || member.id)}
                                                onChange={selectMembers}
                                                options={memberSelectOptions}
                                                onInputChange={setMemberQuery}
                                                placeholder="Select or type to add"
                                                isMulti
                                                isModal
                                                isLoading={membersLoading}
                                            />
                                        </div>
                                    </div>
                                    <div className="admin-group-rule-form__actions">
                                        <div className="admin-group-rule-form__actions-end">
                                            <button type="button" className="btn-new" onClick={onClose} disabled={saving}>Cancel</button>
                                            <LoadingButton onClick={saveGroup} loading={saving}>
                                                {editingId ? 'Save' : 'Create group rule'}
                                            </LoadingButton>
                                        </div>
                                    </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </BaseModal>
    );
};

export default ManageGroupsModal;
