// // // import BaseModal from '@components/ui/BaseModal';
// // // import InteractiveIcon from '@components/ui/InteractiveIcon';
// // // import { showError, showSuccess } from '@components/ui/toast/toastNotification';
// // // import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
// // // import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
// // // import closeIcon from '@images/close-icon.svg';
// // // import closeIconHover from '@images/close-icon-hover.svg';
// // // import chevronDownIcon from '@images/chevron-down-icon.svg';
// // // import noteIcon from '@images/menu-icon.svg';
// // // import memberIcon from '@images/profile-icon.svg';
// // // import RuleHistoryPanel from './RuleHistoryPanel';
// // // import RuleSearchSelect, { type RuleSearchOption } from '@features/AdminAiRuleMail/RuleSearchSelect';
// // // import { adminGetGroups, adminSearchAiGroupExcludeUsers } from '@services/adminService/adminService';
// // // import {
// // //     adminCreateRule,
// // //     adminDetectRuleIntent,
// // //     adminGetRule,
// // //     adminGetRules,
// // //     adminUpdateRule,
// // //     type RuleWritePayload,
// // // } from '@services/adminService/adminRuleService';
// // // import { useEffect, useLayoutEffect, useRef, useState } from 'react';
// // // import {
// // //     apiErrorMessage,
// // //     isSuccess,
// // //     readDetectedIntent,
// // //     readId,
// // //     readRule,
// // //     readRuleList,
// // //     RULE_NAME_MAX,
// // //     RULE_NOTE_MAX,
// // //     RULE_TEXT_MAX,
// // //     type AdminRule,
// // // } from './ruleModel';

// // // interface RuleFormModalProps {
// // //     /** Rule id to edit; null to create. */
// // //     ruleId: string | null;
// // //     onClose: () => void;
// // //     onSaved: () => void;
// // // }

// // // const SEARCH_DELAY_MS = 300;
// // // const USER_PREFIX = 'user:';
// // // const GROUP_PREFIX = 'group:';

// // // type FieldErrors = Partial<Record<'name' | 'rule' | 'note' | 'members', string>>;

// // // interface FormState {
// // //     name: string;
// // //     rule: string;
// // //     isDefault: boolean;
// // //     isActive: boolean;
// // //     note: string;
// // //     members: RuleSearchOption[];
// // // }

// // // const EMPTY_FORM: FormState = {
// // //     name: '',
// // //     rule: '',
// // //     isDefault: false,
// // //     isActive: true,
// // //     note: '',
// // //     members: [],
// // // };

// // // const userIdsOf = (members: RuleSearchOption[]) =>
// // //     members.filter((m) => m.id.startsWith(USER_PREFIX)).map((m) => m.id.slice(USER_PREFIX.length));
// // // const groupIdsOf = (members: RuleSearchOption[]) =>
// // //     members.filter((m) => m.id.startsWith(GROUP_PREFIX)).map((m) => m.id.slice(GROUP_PREFIX.length));

// // // const sameIds = (a: string[], b: string[]) => {
// // //     if (a.length !== b.length) return false;
// // //     const set = new Set(a);
// // //     return b.every((id) => set.has(id));
// // // };

// // // const formFromRule = (rule: AdminRule): FormState => ({
// // //     name: rule.name,
// // //     rule: rule.rule,
// // //     isDefault: rule.isDefault,
// // //     isActive: rule.isActive,
// // //     note: rule.note,
// // //     members: [
// // //         ...rule.members.users.map((user) => ({
// // //             id: `${USER_PREFIX}${user.id}`,
// // //             label: user.name,
// // //             detail: user.email || undefined,
// // //         })),
// // //         ...rule.members.groups.map((group) => ({
// // //             id: `${GROUP_PREFIX}${group.id}`,
// // //             label: group.name,
// // //             detail: `Group · ${group.memberCount} member${group.memberCount === 1 ? '' : 's'}`,
// // //         })),
// // //     ],
// // // });

// // // const RuleFormModal = ({ ruleId, onClose, onSaved }: RuleFormModalProps) => {
// // //     const isEdit = !!ruleId;
// // //     const [form, setForm] = useState<FormState>(EMPTY_FORM);
// // //     const [initial, setInitial] = useState<FormState | null>(null);
// // //     const [loading, setLoading] = useState(isEdit);
// // //     const [saving, setSaving] = useState(false);
// // //     const [errors, setErrors] = useState<FieldErrors>({});
// // //     /** Set while asking whether to replace the current default rule. */
// // //     const [replaceDefaultName, setReplaceDefaultName] = useState<string | null>(null);
// // //     const [historyOpen, setHistoryOpen] = useState(false);

// // //     const [intent, setIntent] = useState('');
// // //     const [intentLoading, setIntentLoading] = useState(false);
// // //     const [intentError, setIntentError] = useState('');
// // //     const lastDetectedRuleRef = useRef('');
// // //     const intentRequestRef = useRef(0);

// // //     const [intentExpanded, setIntentExpanded] = useState(false);
// // //     const ruleInputRef = useRef<HTMLTextAreaElement | null>(null);

// // //     const [memberQuery, setMemberQuery] = useState('');
// // //     const [memberOptions, setMemberOptions] = useState<RuleSearchOption[]>([]);
// // //     const [memberLoading, setMemberLoading] = useState(false);

// // //     const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
// // //         setForm((current) => ({ ...current, [key]: value }));
// // //         if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
// // //     };

// // //     useEffect(() => {
// // //         if (!ruleId) return;
// // //         let cancelled = false;
// // //         const load = async () => {
// // //             setLoading(true);
// // //             const response = await adminGetRule(ruleId);
// // //             if (cancelled) return;
// // //             const rule = isSuccess(response) ? readRule(response) : null;
// // //             if (!rule) {
// // //                 showError(apiErrorMessage(response, 'The rule could not be loaded.'));
// // //                 onClose();
// // //                 return;
// // //             }
// // //             const next = formFromRule(rule);
// // //             setForm(next);
// // //             setInitial(next);
// // //             setIntent(rule.intentStatus === 'ready' ? rule.detectedIntent : '');
// // //             lastDetectedRuleRef.current = rule.intentStatus === 'ready' ? rule.rule : '';
// // //             setLoading(false);
// // //         };
// // //         load();
// // //         return () => {
// // //             cancelled = true;
// // //         };
// // //         // onClose is stable enough for a one-time load; re-running would refetch.
// // //         // eslint-disable-next-line react-hooks/exhaustive-deps
// // //     }, [ruleId]);

// // //     // Users and groups for the member picker, searched together.
// // //     useEffect(() => {
// // //         if (form.isDefault) return;
// // //         let cancelled = false;
// // //         const handle = setTimeout(async () => {
// // //             setMemberLoading(true);
// // //             const search = memberQuery.trim() || undefined;
// // //             const [usersResponse, groupsResponse] = await Promise.all([
// // //                 adminSearchAiGroupExcludeUsers({ search, limit: 20 }),
// // //                 adminGetGroups({ search, page: 1, limit: 20 }),
// // //             ]);
// // //             if (cancelled) return;
// // //             const users = isSuccess(usersResponse) && Array.isArray(usersResponse?.data?.users)
// // //                 ? usersResponse.data.users
// // //                 : [];
// // //             const groupsData = groupsResponse?.data;
// // //             const groups = isSuccess(groupsResponse)
// // //                 ? (Array.isArray(groupsData?.groups) ? groupsData.groups : Array.isArray(groupsData) ? groupsData : [])
// // //                 : [];
// // //             const options: RuleSearchOption[] = [
// // //                 ...users
// // //                     .map((raw: any): RuleSearchOption | null => {
// // //                         const id = readId(raw) || (typeof raw?.userId === 'string' ? raw.userId : '');
// // //                         if (!id) return null;
// // //                         const name = typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : '';
// // //                         const email = typeof raw?.email === 'string' ? raw.email.trim() : '';
// // //                         return { id: `${USER_PREFIX}${id}`, label: name || email || 'User', detail: email || undefined };
// // //                     })
// // //                     .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
// // //                 ...groups
// // //                     .map((raw: any): RuleSearchOption | null => {
// // //                         const id = readId(raw);
// // //                         if (!id) return null;
// // //                         const count = Number(raw?.memberCount ?? raw?.membersCount ?? raw?.members?.length ?? 0) || 0;
// // //                         return {
// // //                             id: `${GROUP_PREFIX}${id}`,
// // //                             label: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Group',
// // //                             detail: `Group · ${count} member${count === 1 ? '' : 's'}`,
// // //                         };
// // //                     })
// // //                     .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
// // //             ];
// // //             setMemberOptions(options);
// // //             setMemberLoading(false);
// // //         }, SEARCH_DELAY_MS);
// // //         return () => {
// // //             cancelled = true;
// // //             clearTimeout(handle);
// // //         };
// // //     }, [memberQuery, form.isDefault]);

// // //     const detectIntent = async () => {
// // //         const text = form.rule.trim();
// // //         if (!text) {
// // //             setErrors((current) => ({ ...current, rule: 'Enter a rule first.' }));
// // //             return;
// // //         }
// // //         const requestId = ++intentRequestRef.current;
// // //         setIntentLoading(true);
// // //         setIntentError('');
// // //         const response = await adminDetectRuleIntent(text);
// // //         if (requestId !== intentRequestRef.current) return;
// // //         setIntentLoading(false);
// // //         const detected = isSuccess(response) ? readDetectedIntent(response) : '';
// // //         if (!detected) {
// // //             setIntent('');
// // //             setIntentError(apiErrorMessage(response, "Couldn't detect the intent. Try again."));
// // //             return;
// // //         }
// // //         lastDetectedRuleRef.current = text;
// // //         setIntent(detected);
// // //     };

// // //     const handleRuleBlur = () => {
// // //         const text = form.rule.trim();
// // //         if (!text || text === lastDetectedRuleRef.current || intentLoading) return;
// // //         detectIntent();
// // //     };

// // //     const validate = (): FieldErrors => {
// // //         const next: FieldErrors = {};
// // //         const name = form.name.trim();
// // //         const rule = form.rule.trim();
// // //         if (!name) next.name = 'Enter a rule name.';
// // //         else if (name.length > RULE_NAME_MAX) next.name = `Use ${RULE_NAME_MAX} characters or fewer.`;
// // //         if (!rule) next.rule = 'Enter the rule.';
// // //         else if (rule.length > RULE_TEXT_MAX) next.rule = `Use ${RULE_TEXT_MAX} characters or fewer.`;
// // //         if (form.note.trim().length > RULE_NOTE_MAX) next.note = `Use ${RULE_NOTE_MAX} characters or fewer.`;
// // //         if (!form.isDefault && form.members.length === 0) next.members = 'Add at least one member or group.';
// // //         return next;
// // //     };

// // //     const buildPayload = (): RuleWritePayload => {
// // //         const full: RuleWritePayload = {
// // //             name: form.name.trim(),
// // //             rule: form.rule.trim(),
// // //             isDefault: form.isDefault,
// // //             memberIds: form.isDefault ? [] : userIdsOf(form.members),
// // //             groupIds: form.isDefault ? [] : groupIdsOf(form.members),
// // //             note: form.note.trim(),
// // //         };
// // //         if (!isEdit || !initial) return full;

// // //         // Edit: send only the fields that changed.
// // //         const changed: RuleWritePayload = {};
// // //         if (full.name !== initial.name.trim()) changed.name = full.name;
// // //         if (full.rule !== initial.rule.trim()) changed.rule = full.rule;
// // //         if (full.isDefault !== initial.isDefault) changed.isDefault = full.isDefault;
// // //         if (full.note !== initial.note.trim()) changed.note = full.note;
// // //         if (form.isActive !== initial.isActive) changed.isActive = form.isActive;
// // //         const initialUsers = initial.isDefault ? [] : userIdsOf(initial.members);
// // //         const initialGroups = initial.isDefault ? [] : groupIdsOf(initial.members);
// // //         if (!sameIds(full.memberIds ?? [], initialUsers)) changed.memberIds = full.memberIds;
// // //         if (!sameIds(full.groupIds ?? [], initialGroups)) changed.groupIds = full.groupIds;
// // //         return changed;
// // //     };

// // //     /** Name of another rule that is currently the default, or null. */
// // //     const findOtherDefault = async (): Promise<string | null> => {
// // //         const response = await adminGetRules({ isDefault: true, limit: 1 });
// // //         // If the check fails, save anyway: the server still swaps the default safely
// // //         // and the success toast names the rule it replaced.
// // //         if (!isSuccess(response)) return null;
// // //         const current = readRuleList(response).rules.find((rule) => rule.id !== ruleId);
// // //         return current ? (current.name || 'Another rule') : null;
// // //     };

// // //     const save = async (confirmedReplace = false) => {
// // //         const nextErrors = validate();
// // //         setErrors(nextErrors);
// // //         if (Object.values(nextErrors).some(Boolean)) return;

// // //         const payload = buildPayload();
// // //         if (isEdit && Object.keys(payload).length === 0) {
// // //             onClose();
// // //             return;
// // //         }

// // //         setSaving(true);
// // //         try {
// // //             const becomingDefault = form.isDefault && (!isEdit || !initial?.isDefault);
// // //             if (becomingDefault && !confirmedReplace) {
// // //                 const otherDefault = await findOtherDefault();
// // //                 if (otherDefault) {
// // //                     setReplaceDefaultName(otherDefault);
// // //                     return;
// // //                 }
// // //             }

// // //             const response = isEdit && ruleId
// // //                 ? await adminUpdateRule(ruleId, payload)
// // //                 : await adminCreateRule(payload);
// // //             if (!isSuccess(response)) {
// // //                 const message = apiErrorMessage(response, 'The rule could not be saved.');
// // //                 // 409 is either a duplicate name, or another admin made a rule the default at the same time.
// // //                 const isDefaultConflict = /default/i.test(message);
// // //                 if (Number(response?.statusCode) === 409 && !isDefaultConflict) {
// // //                     setErrors((current) => ({ ...current, name: message }));
// // //                 } else {
// // //                     showError(message);
// // //                 }
// // //                 return;
// // //             }
// // //             const data = response?.data ?? {};
// // //             const replaced = data.replacedDefault && typeof data.replacedDefault === 'object' ? data.replacedDefault : null;
// // //             const serverToast = typeof data.message === 'string' && data.message.trim() ? data.message.trim() : '';
// // //             const baseToast = isEdit ? 'Rule updated' : 'Rule created';
// // //             showSuccess(
// // //                 serverToast
// // //                 || (replaced?.name ? `${baseToast}. It replaces "${replaced.name}" as the default rule.` : baseToast),
// // //             );
// // //             onSaved();
// // //             onClose();
// // //         } finally {
// // //             setSaving(false);
// // //         }
// // //     };

// // //     const ruleChanged = form.rule.trim() !== lastDetectedRuleRef.current;
// // //     const showIntent = intentLoading || !!intent || !!intentError;
// // //     const showRuleCount = form.rule.length > RULE_TEXT_MAX * 0.8;

// // //     // The rule box starts as one line and grows with its text.
// // //     useLayoutEffect(() => {
// // //         const el = ruleInputRef.current;
// // //         if (!el) return;
// // //         el.style.height = 'auto';
// // //         el.style.height = `${el.scrollHeight}px`;
// // //     }, [form.rule, loading]);

// // //     const removeMember = (id: string) => update('members', form.members.filter((m) => m.id !== id));

// // //     return (
// // //         <BaseModal
// // //             isOpen
// // //             onClose={saving ? () => undefined : onClose}
// // //             zIndex={1070}
// // //             closeOnBackdrop={!saving}
// // //             closeOnEsc={!saving}
// // //             draggable
// // //             showBackdrop
// // //             dragHandleSelector=".drag-handle"
// // //             width="min(100vw, 620px)"
// // //             maxWidth="95vw"
// // //         >
// // //             <div className="admin-group-rule-modal admin-rule-form-modal">
// // //                 <div className="modal-dialog modal-dialog-centered">
// // //                     <div className="modal-content">
// // //                         <div className="modal-header drag-handle">
// // //                             <button type="button" className="expand-btn btn hover-link icon-hover-effect drag-handle-btn">
// // //                                 <InteractiveIcon
// // //                                     defaultIcon={arrowPointingOutIcon}
// // //                                     hoverIcon={arrowPointingOutIconHover}
// // //                                     activeIcon=""
// // //                                     isActive={false}
// // //                                     alt=""
// // //                                     className="interactive-icon hover-image"
// // //                                     renderAs="img"
// // //                                     tooltip="Move"
// // //                                 />
// // //                             </button>
// // //                             <h5 className="modal-title modal-title-center">{isEdit ? 'Edit Rule' : 'Add Rule'}</h5>
// // //                             <button type="button" className="btn-close hover-link btn icon-hover-effect" onClick={onClose} disabled={saving} aria-label="Close">
// // //                                 <InteractiveIcon
// // //                                     defaultIcon={closeIcon}
// // //                                     hoverIcon={closeIconHover}
// // //                                     activeIcon=""
// // //                                     isActive={false}
// // //                                     alt=""
// // //                                     className="interactive-icon hover-image"
// // //                                     renderAs="img"
// // //                                     tooltip="Close"
// // //                                 />
// // //                             </button>
// // //                         </div>
// // //                         <div className="modal-body admin-rule-form">
// // //                             {loading ? (
// // //                                 <p className="admin-rule-form__status">Loading rule…</p>
// // //                             ) : (
// // //                                 <>
// // //                                     <div className="form-group form-row admin-rule-form__field">
// // //                                         <label className="control-label" htmlFor="rule-name">Rule Name</label>
// // //                                         <input
// // //                                             id="rule-name"
// // //                                             className={`form-control${errors.name ? ' is-invalid' : ''}`}
// // //                                             value={form.name}
// // //                                             maxLength={RULE_NAME_MAX}
// // //                                             placeholder="Add name"
// // //                                             onChange={(event) => update('name', event.target.value)}
// // //                                         />
// // //                                         {errors.name && <p className="admin-rule-form__error">{errors.name}</p>}
// // //                                     </div>

// // //                                     <div className="form-group form-row admin-rule-form__field">
// // //                                         <label className="control-label" htmlFor="rule-text">Rule</label>
// // //                                         <textarea
// // //                                             id="rule-text"
// // //                                             ref={ruleInputRef}
// // //                                             rows={1}
// // //                                             className={`form-control admin-ai-rule-prompt admin-rule-form__rule${errors.rule ? ' is-invalid' : ''}`}
// // //                                             maxLength={RULE_TEXT_MAX}
// // //                                             placeholder="Add rule"
// // //                                             value={form.rule}
// // //                                             onChange={(event) => update('rule', event.target.value.slice(0, RULE_TEXT_MAX))}
// // //                                             onBlur={handleRuleBlur}
// // //                                         />
// // //                                         {showRuleCount && (
// // //                                             <span className="admin-rule-form__count">{form.rule.length}/{RULE_TEXT_MAX}</span>
// // //                                         )}
// // //                                         {errors.rule && <p className="admin-rule-form__error">{errors.rule}</p>}
// // //                                     </div>

// // //                                     {showIntent && (
// // //                                         <div className={`admin-rule-intent-box${intentError ? ' is-error' : ''}${intentExpanded ? ' is-expanded' : ''}`}>
// // //                                             <svg className="admin-rule-intent-box__icon" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
// // //                                                 <path d="M8 3.5 9.3 7.2a2 2 0 0 0 1.2 1.2L14.2 9.7l-3.7 1.3a2 2 0 0 0-1.2 1.2L8 15.9l-1.3-3.7a2 2 0 0 0-1.2-1.2L1.8 9.7l3.7-1.3a2 2 0 0 0 1.2-1.2L8 3.5Z" fill="#0097EF" />
// // //                                                 <path d="M15 1.5l.6 1.6a1 1 0 0 0 .6.6l1.6.6-1.6.6a1 1 0 0 0-.6.6l-.6 1.6-.6-1.6a1 1 0 0 0-.6-.6l-1.6-.6 1.6-.6a1 1 0 0 0 .6-.6l.6-1.6Z" fill="#0097EF" />
// // //                                                 <path d="M15.5 13.5l.4 1a.8.8 0 0 0 .5.5l1 .4-1 .4a.8.8 0 0 0-.5.5l-.4 1-.4-1a.8.8 0 0 0-.5-.5l-1-.4 1-.4a.8.8 0 0 0 .5-.5l.4-1Z" fill="#0097EF" />
// // //                                             </svg>
// // //                                             <div className="admin-rule-intent-box__content">
// // //                                                 <span className="admin-rule-intent-box__label">Detected intent</span>
// // //                                                 <p className="admin-rule-intent-box__text">
// // //                                                     {intentLoading ? 'Reading the rule…' : intentError || intent}
// // //                                                 </p>
// // //                                                 {!intentLoading && (intentError || (intent && ruleChanged)) && (
// // //                                                     <p className="admin-rule-intent-box__hint">
// // //                                                         {intentError ? '' : 'The rule changed. '}
// // //                                                         <button type="button" className="admin-rule-link-btn" onClick={detectIntent}>
// // //                                                             {intentError ? 'Try again' : 'Detect again'}
// // //                                                         </button>
// // //                                                     </p>
// // //                                                 )}
// // //                                             </div>
// // //                                             {!intentLoading && !intentError && (
// // //                                                 <button
// // //                                                     type="button"
// // //                                                     className="admin-rule-intent-box__toggle"
// // //                                                     onClick={() => setIntentExpanded((open) => !open)}
// // //                                                     aria-expanded={intentExpanded}
// // //                                                     aria-label={intentExpanded ? 'Show less' : 'Show more'}
// // //                                                 >
// // //                                                     <img src={chevronDownIcon} alt="" />
// // //                                                 </button>
// // //                                             )}
// // //                                         </div>
// // //                                     )}

// // //                                     <div className="admin-rule-form__options">
// // //                                         <div className="admin-rule-form__check">
// // //                                             <div className="blue checkbox-custom table-check">
// // //                                                 <input
// // //                                                     type="checkbox"
// // //                                                     id="rule-default"
// // //                                                     className="list-child"
// // //                                                     checked={form.isDefault}
// // //                                                     onChange={(event) => update('isDefault', event.target.checked)}
// // //                                                 />
// // //                                                 <label htmlFor="rule-default" className="label-text" />
// // //                                             </div>
// // //                                             <label htmlFor="rule-default" className="admin-rule-form__check-label">
// // //                                                 Default Rule <span className="admin-rule-form__check-hint">(Apply this rule to all members.)</span>
// // //                                             </label>
// // //                                         </div>
// // //                                         {/* {isEdit && (
// // //                                             <div className="admin-rule-form__check">
// // //                                                 <div className="blue checkbox-custom table-check">
// // //                                                     <input
// // //                                                         type="checkbox"
// // //                                                         id="rule-active"
// // //                                                         className="list-child"
// // //                                                         checked={form.isActive}
// // //                                                         onChange={(event) => update('isActive', event.target.checked)}
// // //                                                     />
// // //                                                     <label htmlFor="rule-active" className="label-text" />
// // //                                                 </div>
// // //                                                 <label htmlFor="rule-active" className="admin-rule-form__check-label">Active</label>
// // //                                             </div>
// // //                                         )} */}
// // //                                     </div>

// // //                                     {form.isDefault ? (
// // //                                         <p className="admin-rule-form__applies-all">Applies to every member</p>
// // //                                     ) : (
// // //                                         <div className="form-group form-row admin-rule-form__field">
// // //                                             <label className="control-label" htmlFor="rule-members">Members</label>
// // //                                             <RuleSearchSelect
// // //                                                 inputId="rule-members"
// // //                                                 placeholder="Add members"
// // //                                                 selected={form.members}
// // //                                                 options={memberOptions}
// // //                                                 query={memberQuery}
// // //                                                 loading={memberLoading}
// // //                                                 emptyText="No users or groups found"
// // //                                                 onQueryChange={setMemberQuery}
// // //                                                 onSelect={(option) => update('members', [...form.members, option])}
// // //                                                 onRemove={removeMember}
// // //                                                 hideSelected
// // //                                                 leadingIcon={memberIcon}
// // //                                             />
// // //                                             {form.members.length > 0 && (
// // //                                                 <ul className="admin-rule-member-list">
// // //                                                     {form.members.map((member) => (
// // //                                                         <li key={member.id} className="admin-rule-member-list__item">
// // //                                                             <span className="admin-rule-member-list__name">{member.label}</span>
// // //                                                             {member.detail && member.detail !== member.label && (
// // //                                                                 <>
// // //                                                                     <span className="admin-rule-member-list__dot" aria-hidden="true" />
// // //                                                                     <span className="admin-rule-member-list__detail">{member.detail}</span>
// // //                                                                 </>
// // //                                                             )}
// // //                                                             <button
// // //                                                                 type="button"
// // //                                                                 className="admin-rule-member-list__remove"
// // //                                                                 onClick={() => removeMember(member.id)}
// // //                                                                 aria-label={`Remove ${member.label}`}
// // //                                                             >
// // //                                                                 <img src={closeIcon} alt="" />
// // //                                                             </button>
// // //                                                         </li>
// // //                                                     ))}
// // //                                                 </ul>
// // //                                             )}
// // //                                             {errors.members && <p className="admin-rule-form__error">{errors.members}</p>}
// // //                                         </div>
// // //                                     )}

// // //                                     <div className="form-group form-row admin-rule-form__field">
// // //                                         <label className="control-label" htmlFor="rule-note">Note</label>
// // //                                         <div className="admin-rule-form__note">
// // //                                             <img src={noteIcon} alt="" className="admin-rule-form__note-icon" />
// // //                                             <textarea
// // //                                                 id="rule-note"
// // //                                                 className={`form-control admin-ai-rule-prompt admin-rule-form__note-input${errors.note ? ' is-invalid' : ''}`}
// // //                                                 rows={3}
// // //                                                 maxLength={RULE_NOTE_MAX}
// // //                                                 placeholder="Add a note"
// // //                                                 value={form.note}
// // //                                                 onChange={(event) => update('note', event.target.value.slice(0, RULE_NOTE_MAX))}
// // //                                             />
// // //                                         </div>
// // //                                         {errors.note && <p className="admin-rule-form__error">{errors.note}</p>}
// // //                                     </div>

// // //                                     {historyOpen && ruleId && <RuleHistoryPanel ruleId={ruleId} />}

// // //                                     <div className="admin-rule-form__footer">
// // //                                         <button type="button" className="btn-new" onClick={onClose} disabled={saving}>Cancel</button>
// // //                                         <div className="admin-rule-form__footer-end">
// // //                                             <button
// // //                                                 type="button"
// // //                                                 className={`btn-new${historyOpen ? ' active' : ''}`}
// // //                                                 onClick={() => setHistoryOpen((open) => !open)}
// // //                                                 disabled={saving || !isEdit}
// // //                                                 aria-expanded={historyOpen}
// // //                                                 title={isEdit ? (historyOpen ? 'Hide history' : 'Show this rule\'s history') : 'History is available after the rule is saved'}
// // //                                             >
// // //                                                 {historyOpen ? 'Hide history' : 'History'}
// // //                                             </button>
// // //                                             <button type="button" className="btn-new btn-new-bg" onClick={() => save()} disabled={saving}>
// // //                                                 {saving ? 'Saving…' : 'Save'}
// // //                                             </button>
// // //                                         </div>
// // //                                     </div>
// // //                                 </>
// // //                             )}
// // //                         </div>
// // //                     </div>
// // //                 </div>
// // //             </div>
// // //             {replaceDefaultName !== null && (
// // //                 <BaseModal
// // //                     isOpen
// // //                     onClose={() => setReplaceDefaultName(null)}
// // //                     zIndex={1080}
// // //                     closeOnBackdrop
// // //                     closeOnEsc
// // //                     showBackdrop
// // //                     width="min(100vw, 420px)"
// // //                     maxWidth="95vw"
// // //                 >
// // //                     <div className="admin-group-rule-modal admin-rule-confirm">
// // //                         <div className="modal-dialog modal-dialog-centered">
// // //                             <div className="modal-content">
// // //                                 <div className="modal-header">
// // //                                     <h5 className="modal-title modal-title-center">Replace default rule?</h5>
// // //                                 </div>
// // //                                 <div className="modal-body admin-rule-confirm__body">
// // //                                     <p className="admin-rule-confirm__text">
// // //                                         "{replaceDefaultName}" is the current default rule. Make this rule the default instead?
// // //                                     </p>
// // //                                     <div className="admin-rule-form__footer">
// // //                                         <button type="button" className="btn-new" onClick={() => setReplaceDefaultName(null)}>
// // //                                             Cancel
// // //                                         </button>
// // //                                         <button
// // //                                             type="button"
// // //                                             className="btn-new btn-new-bg"
// // //                                             onClick={() => {
// // //                                                 setReplaceDefaultName(null);
// // //                                                 save(true);
// // //                                             }}
// // //                                         >
// // //                                             Replace
// // //                                         </button>
// // //                                     </div>
// // //                                 </div>
// // //                             </div>
// // //                         </div>
// // //                     </div>
// // //                 </BaseModal>
// // //             )}
// // //         </BaseModal>
// // //     );
// // // };

// // // export default RuleFormModal;



// // import BaseModal from '@components/ui/BaseModal';
// // import InteractiveIcon from '@components/ui/InteractiveIcon';
// // import { showError, showSuccess } from '@components/ui/toast/toastNotification';
// // import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
// // import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
// // import closeIcon from '@images/close-icon.svg';
// // import closeIconHover from '@images/close-icon-hover.svg';
// // import chevronDownIcon from '@images/chevron-down-icon.svg';
// // import noteIcon from '@images/menu-icon.svg';
// // import memberIcon from '@images/profile-icon.svg';
// // import RuleHistoryPanel from './RuleHistoryPanel';
// // import RuleSearchSelect, { type RuleSearchOption } from '@features/AdminAiRuleMail/RuleSearchSelect';
// // import { adminGetGroups, adminSearchAiGroupExcludeUsers } from '@services/adminService/adminService';
// // import {
// //     adminCreateRule,
// //     adminDetectRuleIntent,
// //     adminGetRule,
// //     adminGetRules,
// //     adminUpdateRule,
// //     type RuleWritePayload,
// // } from '@services/adminService/adminRuleService';
// // import { useEffect, useLayoutEffect, useRef, useState } from 'react';
// // import {
// //     apiErrorMessage,
// //     isSuccess,
// //     readDetectedIntent,
// //     readId,
// //     readRule,
// //     readRuleList,
// //     RULE_NAME_MAX,
// //     RULE_NOTE_MAX,
// //     RULE_TEXT_MAX,
// //     type AdminRule,
// // } from './ruleModel';

// // interface RuleFormModalProps {
// //     /** Rule id to edit; null to create. */
// //     ruleId: string | null;
// //     onClose: () => void;
// //     onSaved: () => void;
// // }

// // const SEARCH_DELAY_MS = 300;
// // const USER_PREFIX = 'user:';
// // const GROUP_PREFIX = 'group:';

// // type FieldErrors = Partial<Record<'name' | 'rule' | 'note' | 'members', string>>;

// // interface FormState {
// //     name: string;
// //     rule: string;
// //     isDefault: boolean;
// //     isActive: boolean;
// //     note: string;
// //     members: RuleSearchOption[];
// // }

// // const EMPTY_FORM: FormState = {
// //     name: '',
// //     rule: '',
// //     isDefault: false,
// //     isActive: true,
// //     note: '',
// //     members: [],
// // };

// // const userIdsOf = (members: RuleSearchOption[]) =>
// //     members.filter((m) => m.id.startsWith(USER_PREFIX)).map((m) => m.id.slice(USER_PREFIX.length));
// // const groupIdsOf = (members: RuleSearchOption[]) =>
// //     members.filter((m) => m.id.startsWith(GROUP_PREFIX)).map((m) => m.id.slice(GROUP_PREFIX.length));

// // const sameIds = (a: string[], b: string[]) => {
// //     if (a.length !== b.length) return false;
// //     const set = new Set(a);
// //     return b.every((id) => set.has(id));
// // };

// // const formFromRule = (rule: AdminRule): FormState => ({
// //     name: rule.name,
// //     rule: rule.rule,
// //     isDefault: rule.isDefault,
// //     isActive: rule.isActive,
// //     note: rule.note,
// //     members: [
// //         ...rule.members.users.map((user) => ({
// //             id: `${USER_PREFIX}${user.id}`,
// //             label: user.name,
// //             detail: user.email || undefined,
// //         })),
// //         ...rule.members.groups.map((group) => ({
// //             id: `${GROUP_PREFIX}${group.id}`,
// //             label: group.name,
// //             detail: `Group · ${group.memberCount} member${group.memberCount === 1 ? '' : 's'}`,
// //         })),
// //     ],
// // });

// // const RuleFormModal = ({ ruleId, onClose, onSaved }: RuleFormModalProps) => {
// //     const isEdit = !!ruleId;
// //     const [form, setForm] = useState<FormState>(EMPTY_FORM);
// //     const [initial, setInitial] = useState<FormState | null>(null);
// //     const [loading, setLoading] = useState(isEdit);
// //     const [saving, setSaving] = useState(false);
// //     const [errors, setErrors] = useState<FieldErrors>({});
// //     /** Set while asking whether to replace the current default rule. */
// //     const [replaceDefaultName, setReplaceDefaultName] = useState<string | null>(null);
// //     const [historyOpen, setHistoryOpen] = useState(false);

// //     const [intent, setIntent] = useState('');
// //     const [intentLoading, setIntentLoading] = useState(false);
// //     const [intentError, setIntentError] = useState('');
// //     const lastDetectedRuleRef = useRef('');
// //     const intentRequestRef = useRef(0);

// //     const [intentExpanded, setIntentExpanded] = useState(false);
// //     const ruleInputRef = useRef<HTMLTextAreaElement | null>(null);
// //     /** True when the detected intent is longer than two lines. */
// //     const [intentClipped, setIntentClipped] = useState(false);
// //     const intentTextRef = useRef<HTMLParagraphElement | null>(null);

// //     const [memberQuery, setMemberQuery] = useState('');
// //     const [memberOptions, setMemberOptions] = useState<RuleSearchOption[]>([]);
// //     const [memberLoading, setMemberLoading] = useState(false);

// //     const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
// //         setForm((current) => ({ ...current, [key]: value }));
// //         if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
// //     };

// //     useEffect(() => {
// //         if (!ruleId) return;
// //         let cancelled = false;
// //         const load = async () => {
// //             setLoading(true);
// //             const response = await adminGetRule(ruleId);
// //             if (cancelled) return;
// //             const rule = isSuccess(response) ? readRule(response) : null;
// //             if (!rule) {
// //                 showError(apiErrorMessage(response, 'The rule could not be loaded.'));
// //                 onClose();
// //                 return;
// //             }
// //             const next = formFromRule(rule);
// //             setForm(next);
// //             setInitial(next);
// //             setIntent(rule.intentStatus === 'ready' ? rule.detectedIntent : '');
// //             lastDetectedRuleRef.current = rule.intentStatus === 'ready' ? rule.rule : '';
// //             setLoading(false);
// //         };
// //         load();
// //         return () => {
// //             cancelled = true;
// //         };
// //         // onClose is stable enough for a one-time load; re-running would refetch.
// //         // eslint-disable-next-line react-hooks/exhaustive-deps
// //     }, [ruleId]);

// //     // Users and groups for the member picker, searched together.
// //     useEffect(() => {
// //         if (form.isDefault) return;
// //         let cancelled = false;
// //         const handle = setTimeout(async () => {
// //             setMemberLoading(true);
// //             const search = memberQuery.trim() || undefined;
// //             const [usersResponse, groupsResponse] = await Promise.all([
// //                 adminSearchAiGroupExcludeUsers({ search, limit: 20 }),
// //                 adminGetGroups({ search, page: 1, limit: 20 }),
// //             ]);
// //             if (cancelled) return;
// //             const users = isSuccess(usersResponse) && Array.isArray(usersResponse?.data?.users)
// //                 ? usersResponse.data.users
// //                 : [];
// //             const groupsData = groupsResponse?.data;
// //             const groups = isSuccess(groupsResponse)
// //                 ? (Array.isArray(groupsData?.groups) ? groupsData.groups : Array.isArray(groupsData) ? groupsData : [])
// //                 : [];
// //             const options: RuleSearchOption[] = [
// //                 ...users
// //                     .map((raw: any): RuleSearchOption | null => {
// //                         const id = readId(raw) || (typeof raw?.userId === 'string' ? raw.userId : '');
// //                         if (!id) return null;
// //                         const name = typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : '';
// //                         const email = typeof raw?.email === 'string' ? raw.email.trim() : '';
// //                         return { id: `${USER_PREFIX}${id}`, label: name || email || 'User', detail: email || undefined };
// //                     })
// //                     .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
// //                 ...groups
// //                     .map((raw: any): RuleSearchOption | null => {
// //                         const id = readId(raw);
// //                         if (!id) return null;
// //                         const count = Number(raw?.memberCount ?? raw?.membersCount ?? raw?.members?.length ?? 0) || 0;
// //                         return {
// //                             id: `${GROUP_PREFIX}${id}`,
// //                             label: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Group',
// //                             detail: `Group · ${count} member${count === 1 ? '' : 's'}`,
// //                         };
// //                     })
// //                     .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
// //             ];
// //             setMemberOptions(options);
// //             setMemberLoading(false);
// //         }, SEARCH_DELAY_MS);
// //         return () => {
// //             cancelled = true;
// //             clearTimeout(handle);
// //         };
// //     }, [memberQuery, form.isDefault]);

// //     const detectIntent = async () => {
// //         const text = form.rule.trim();
// //         if (!text) {
// //             setErrors((current) => ({ ...current, rule: 'Enter a rule first.' }));
// //             return;
// //         }
// //         const requestId = ++intentRequestRef.current;
// //         setIntentLoading(true);
// //         setIntentError('');
// //         const response = await adminDetectRuleIntent(text);
// //         if (requestId !== intentRequestRef.current) return;
// //         setIntentLoading(false);
// //         const detected = isSuccess(response) ? readDetectedIntent(response) : '';
// //         if (!detected) {
// //             setIntent('');
// //             setIntentError(apiErrorMessage(response, "Couldn't detect the intent. Try again."));
// //             return;
// //         }
// //         lastDetectedRuleRef.current = text;
// //         setIntent(detected);
// //     };

// //     const handleRuleBlur = () => {
// //         const text = form.rule.trim();
// //         if (!text || text === lastDetectedRuleRef.current || intentLoading) return;
// //         detectIntent();
// //     };

// //     const validate = (): FieldErrors => {
// //         const next: FieldErrors = {};
// //         const name = form.name.trim();
// //         const rule = form.rule.trim();
// //         if (!name) next.name = 'Enter a rule name.';
// //         else if (name.length > RULE_NAME_MAX) next.name = `Use ${RULE_NAME_MAX} characters or fewer.`;
// //         if (!rule) next.rule = 'Enter the rule.';
// //         else if (rule.length > RULE_TEXT_MAX) next.rule = `Use ${RULE_TEXT_MAX} characters or fewer.`;
// //         if (form.note.trim().length > RULE_NOTE_MAX) next.note = `Use ${RULE_NOTE_MAX} characters or fewer.`;
// //         if (!form.isDefault && form.members.length === 0) next.members = 'Add at least one member or group.';
// //         return next;
// //     };

// //     const buildPayload = (): RuleWritePayload => {
// //         const full: RuleWritePayload = {
// //             name: form.name.trim(),
// //             rule: form.rule.trim(),
// //             isDefault: form.isDefault,
// //             memberIds: form.isDefault ? [] : userIdsOf(form.members),
// //             groupIds: form.isDefault ? [] : groupIdsOf(form.members),
// //             note: form.note.trim(),
// //         };
// //         if (!isEdit || !initial) return full;

// //         // Edit: send only the fields that changed.
// //         const changed: RuleWritePayload = {};
// //         if (full.name !== initial.name.trim()) changed.name = full.name;
// //         if (full.rule !== initial.rule.trim()) changed.rule = full.rule;
// //         if (full.isDefault !== initial.isDefault) changed.isDefault = full.isDefault;
// //         if (full.note !== initial.note.trim()) changed.note = full.note;
// //         if (form.isActive !== initial.isActive) changed.isActive = form.isActive;
// //         const initialUsers = initial.isDefault ? [] : userIdsOf(initial.members);
// //         const initialGroups = initial.isDefault ? [] : groupIdsOf(initial.members);
// //         if (!sameIds(full.memberIds ?? [], initialUsers)) changed.memberIds = full.memberIds;
// //         if (!sameIds(full.groupIds ?? [], initialGroups)) changed.groupIds = full.groupIds;
// //         return changed;
// //     };

// //     /** Name of another rule that is currently the default, or null. */
// //     const findOtherDefault = async (): Promise<string | null> => {
// //         const response = await adminGetRules({ isDefault: true, limit: 1 });
// //         // If the check fails, save anyway: the server still swaps the default safely
// //         // and the success toast names the rule it replaced.
// //         if (!isSuccess(response)) return null;
// //         const current = readRuleList(response).rules.find((rule) => rule.id !== ruleId);
// //         return current ? (current.name || 'Another rule') : null;
// //     };

// //     const save = async (confirmedReplace = false) => {
// //         const nextErrors = validate();
// //         setErrors(nextErrors);
// //         if (Object.values(nextErrors).some(Boolean)) return;

// //         const payload = buildPayload();
// //         if (isEdit && Object.keys(payload).length === 0) {
// //             onClose();
// //             return;
// //         }

// //         setSaving(true);
// //         try {
// //             const becomingDefault = form.isDefault && (!isEdit || !initial?.isDefault);
// //             if (becomingDefault && !confirmedReplace) {
// //                 const otherDefault = await findOtherDefault();
// //                 if (otherDefault) {
// //                     setReplaceDefaultName(otherDefault);
// //                     return;
// //                 }
// //             }

// //             const response = isEdit && ruleId
// //                 ? await adminUpdateRule(ruleId, payload)
// //                 : await adminCreateRule(payload);
// //             if (!isSuccess(response)) {
// //                 const message = apiErrorMessage(response, 'The rule could not be saved.');
// //                 // 409 is either a duplicate name, or another admin made a rule the default at the same time.
// //                 const isDefaultConflict = /default/i.test(message);
// //                 if (Number(response?.statusCode) === 409 && !isDefaultConflict) {
// //                     setErrors((current) => ({ ...current, name: message }));
// //                 } else {
// //                     showError(message);
// //                 }
// //                 return;
// //             }
// //             const data = response?.data ?? {};
// //             const replaced = data.replacedDefault && typeof data.replacedDefault === 'object' ? data.replacedDefault : null;
// //             const serverToast = typeof data.message === 'string' && data.message.trim() ? data.message.trim() : '';
// //             const baseToast = isEdit ? 'Rule updated' : 'Rule created';
// //             showSuccess(
// //                 serverToast
// //                 || (replaced?.name ? `${baseToast}. It replaces "${replaced.name}" as the default rule.` : baseToast),
// //             );
// //             onSaved();
// //             onClose();
// //         } finally {
// //             setSaving(false);
// //         }
// //     };

// //     const ruleChanged = form.rule.trim() !== lastDetectedRuleRef.current;
// //     const showIntent = intentLoading || !!intent || !!intentError;
// //     const showRuleCount = form.rule.length > RULE_TEXT_MAX * 0.8;

// //     // The rule box starts as one line and grows with its text.
// //     useLayoutEffect(() => {
// //         const el = ruleInputRef.current;
// //         if (!el) return;
// //         el.style.height = 'auto';
// //         el.style.height = `${el.scrollHeight}px`;
// //     }, [form.rule, loading]);

// //     // The expand chevron is shown only when the text does not fit.
// //     useLayoutEffect(() => {
// //         const el = intentTextRef.current;
// //         if (!el || intentExpanded) return;
// //         setIntentClipped(el.scrollHeight > el.clientHeight + 1);
// //     }, [intent, intentLoading, intentExpanded, loading]);

// //     const removeMember = (id: string) => update('members', form.members.filter((m) => m.id !== id));

// //     return (
// //         <BaseModal
// //             isOpen
// //             onClose={saving ? () => undefined : onClose}
// //             zIndex={1070}
// //             closeOnBackdrop={!saving}
// //             closeOnEsc={!saving}
// //             draggable
// //             showBackdrop
// //             dragHandleSelector=".drag-handle"
// //             width="min(100vw, 640px)"
// //             maxWidth="95vw"
// //         >
// //             <div className="admin-group-rule-modal admin-rule-form-modal">
// //                 <div className="modal-dialog modal-dialog-centered">
// //                     <div className="modal-content">
// //                         <div className="modal-header drag-handle">
// //                             <button type="button" className="expand-btn btn hover-link icon-hover-effect drag-handle-btn">
// //                                 <InteractiveIcon
// //                                     defaultIcon={arrowPointingOutIcon}
// //                                     hoverIcon={arrowPointingOutIconHover}
// //                                     activeIcon=""
// //                                     isActive={false}
// //                                     alt=""
// //                                     className="interactive-icon hover-image"
// //                                     renderAs="img"
// //                                     tooltip="Move"
// //                                 />
// //                             </button>
// //                             <h5 className="modal-title modal-title-center">{isEdit ? 'Edit Rule' : 'Add Rule'}</h5>
// //                             <button type="button" className="btn-close hover-link btn icon-hover-effect" onClick={onClose} disabled={saving} aria-label="Close">
// //                                 <InteractiveIcon
// //                                     defaultIcon={closeIcon}
// //                                     hoverIcon={closeIconHover}
// //                                     activeIcon=""
// //                                     isActive={false}
// //                                     alt=""
// //                                     className="interactive-icon hover-image"
// //                                     renderAs="img"
// //                                     tooltip="Close"
// //                                 />
// //                             </button>
// //                         </div>
// //                         <div className="modal-body admin-rule-form">
// //                             {loading ? (
// //                                 <p className="admin-rule-form-status">Loading rule…</p>
// //                             ) : (
// //                                 <>
// //                                     <div className="form-group form-row admin-rule-form-field">
// //                                         <label className="control-label" htmlFor="rule-name">Rule Name</label>
// //                                         <input
// //                                             id="rule-name"
// //                                             className={`form-control${errors.name ? ' is-invalid' : ''}`}
// //                                             value={form.name}
// //                                             maxLength={RULE_NAME_MAX}
// //                                             placeholder="Add name"
// //                                             onChange={(event) => update('name', event.target.value)}
// //                                         />
// //                                         {errors.name && <p className="invalid-feedback d-block">{errors.name}</p>}
// //                                     </div>

// //                                     <div className="form-group form-row admin-rule-form-field">
// //                                         <label className="control-label" htmlFor="rule-text">Rule</label>
// //                                         <textarea
// //                                             id="rule-text"
// //                                             ref={ruleInputRef}
// //                                             rows={1}
// //                                             className={`form-control admin-ai-rule-prompt admin-rule-form-rule${errors.rule ? ' is-invalid' : ''}`}
// //                                             maxLength={RULE_TEXT_MAX}
// //                                             placeholder="Add rule"
// //                                             value={form.rule}
// //                                             onChange={(event) => update('rule', event.target.value.slice(0, RULE_TEXT_MAX))}
// //                                             onBlur={handleRuleBlur}
// //                                         />
// //                                         {showRuleCount && (
// //                                             <span className="admin-rule-form-count">{form.rule.length}/{RULE_TEXT_MAX}</span>
// //                                         )}
// //                                         {errors.rule && <p className="invalid-feedback d-block">{errors.rule}</p>}
// //                                     </div>

// //                                     {showIntent && (
// //                                         <div className={`admin-rule-intent-box${intentError ? ' is-error' : ''}${intentExpanded ? ' is-expanded' : ''}${intentLoading ? ' is-loading' : ''}${intentClipped ? ' is-clipped' : ''}`} aria-busy={intentLoading}>
// //                                             <svg className="admin-rule-intent-box-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
// //                                                 <path d="M8 3.5 9.3 7.2a2 2 0 0 0 1.2 1.2L14.2 9.7l-3.7 1.3a2 2 0 0 0-1.2 1.2L8 15.9l-1.3-3.7a2 2 0 0 0-1.2-1.2L1.8 9.7l3.7-1.3a2 2 0 0 0 1.2-1.2L8 3.5Z" fill="#0097EF" />
// //                                                 <path d="M15 1.5l.6 1.6a1 1 0 0 0 .6.6l1.6.6-1.6.6a1 1 0 0 0-.6.6l-.6 1.6-.6-1.6a1 1 0 0 0-.6-.6l-1.6-.6 1.6-.6a1 1 0 0 0 .6-.6l.6-1.6Z" fill="#0097EF" />
// //                                                 <path d="M15.5 13.5l.4 1a.8.8 0 0 0 .5.5l1 .4-1 .4a.8.8 0 0 0-.5.5l-.4 1-.4-1a.8.8 0 0 0-.5-.5l-1-.4 1-.4a.8.8 0 0 0 .5-.5l.4-1Z" fill="#0097EF" />
// //                                             </svg>
// //                                             <div className="admin-rule-intent-box-content">
// //                                                 <span className="admin-rule-intent-box-label">Detected intent</span>
// //                                                 {intentLoading ? (
// //                                                     <div className="admin-rule-intent-box-loader" role="status" aria-label="Reading the rule">
// //                                                         <span />
// //                                                         <span />
// //                                                     </div>
// //                                                 ) : (
// //                                                     <p ref={intentTextRef} className="admin-rule-intent-box-text">
// //                                                         {intentError || intent}
// //                                                     </p>
// //                                                 )}
// //                                                 {!intentLoading && (intentError || (intent && ruleChanged)) && (
// //                                                     <p className="admin-rule-intent-box-hint">
// //                                                         {intentError ? '' : 'The rule changed. '}
// //                                                         <button type="button" className="admin-rule-link-btn" onClick={detectIntent}>
// //                                                             {intentError ? 'Try again' : 'Detect again'}
// //                                                         </button>
// //                                                     </p>
// //                                                 )}
// //                                             </div>
// //                                             {!intentLoading && !intentError && (intentClipped || intentExpanded) && (
// //                                                 <button
// //                                                     type="button"
// //                                                     className="admin-rule-intent-box-toggle"
// //                                                     onClick={() => setIntentExpanded((open) => !open)}
// //                                                     aria-expanded={intentExpanded}
// //                                                     aria-label={intentExpanded ? 'Show less' : 'Show more'}
// //                                                 >
// //                                                     <img src={chevronDownIcon} alt="" />
// //                                                 </button>
// //                                             )}
// //                                         </div>
// //                                     )}

// //                                     <div className="admin-rule-form-options">
// //                                         <div className="admin-rule-form-check">
// //                                             <div className="blue checkbox-custom table-check">
// //                                                 <input
// //                                                     type="checkbox"
// //                                                     id="rule-default"
// //                                                     className="list-child"
// //                                                     checked={form.isDefault}
// //                                                     onChange={(event) => update('isDefault', event.target.checked)}
// //                                                 />
// //                                                 <label htmlFor="rule-default" className="label-text" />
// //                                             </div>
// //                                             <label htmlFor="rule-default" className="admin-rule-form-check-label">
// //                                                 Default Rule <span className="admin-rule-form-check-hint">(Apply this rule to all members.)</span>
// //                                             </label>
// //                                         </div>
// //                                         {/* {isEdit && (
// //                                             <div className="admin-rule-form-check">
// //                                                 <div className="blue checkbox-custom table-check">
// //                                                     <input
// //                                                         type="checkbox"
// //                                                         id="rule-active"
// //                                                         className="list-child"
// //                                                         checked={form.isActive}
// //                                                         onChange={(event) => update('isActive', event.target.checked)}
// //                                                     />
// //                                                     <label htmlFor="rule-active" className="label-text" />
// //                                                 </div>
// //                                                 <label htmlFor="rule-active" className="admin-rule-form-check-label">Active</label>
// //                                             </div>
// //                                         )} */}
// //                                     </div>

// //                                     {!form.isDefault && (
// //                                         <div className="form-group form-row admin-rule-form-field">
// //                                             <label className="control-label" htmlFor="rule-members">Members</label>
// //                                             <RuleSearchSelect
// //                                                 inputId="rule-members"
// //                                                 placeholder="Add members"
// //                                                 selected={form.members}
// //                                                 options={memberOptions}
// //                                                 query={memberQuery}
// //                                                 loading={memberLoading}
// //                                                 emptyText="No users or groups found"
// //                                                 onQueryChange={setMemberQuery}
// //                                                 onSelect={(option) => update('members', [...form.members, option])}
// //                                                 onRemove={removeMember}
// //                                                 hideSelected
// //                                                 leadingIcon={memberIcon}
// //                                             />
// //                                             {form.members.length > 0 && (
// //                                                 <ul className="admin-rule-member-list">
// //                                                     {form.members.map((member) => (
// //                                                         <li key={member.id} className="admin-rule-member-list-item">
// //                                                             <span className="admin-rule-member-list-name">{member.label}</span>
// //                                                             {member.detail && member.detail !== member.label && (
// //                                                                 <>
// //                                                                     <span className="admin-rule-member-list-dot" aria-hidden="true" />
// //                                                                     <span className="admin-rule-member-list-detail">{member.detail}</span>
// //                                                                 </>
// //                                                             )}
// //                                                             <button
// //                                                                 type="button"
// //                                                                 className="admin-rule-member-list-remove"
// //                                                                 onClick={() => removeMember(member.id)}
// //                                                                 aria-label={`Remove ${member.label}`}
// //                                                             >
// //                                                                 <img src={closeIcon} alt="" />
// //                                                             </button>
// //                                                         </li>
// //                                                     ))}
// //                                                 </ul>
// //                                             )}
// //                                             {errors.members && <p className="invalid-feedback d-block">{errors.members}</p>}
// //                                         </div>
// //                                     )}

// //                                     <div className="form-group form-row admin-rule-form-field">
// //                                         <label className="control-label" htmlFor="rule-note">Note</label>
// //                                         <div className="admin-rule-form-note">
// //                                             <img src={noteIcon} alt="" className="admin-rule-form-note-icon" />
// //                                             <textarea
// //                                                 id="rule-note"
// //                                                 className={`form-control admin-ai-rule-prompt admin-rule-form-note-input${errors.note ? ' is-invalid' : ''}`}
// //                                                 rows={3}
// //                                                 maxLength={RULE_NOTE_MAX}
// //                                                 placeholder="Add a note"
// //                                                 value={form.note}
// //                                                 onChange={(event) => update('note', event.target.value.slice(0, RULE_NOTE_MAX))}
// //                                             />
// //                                         </div>
// //                                         {errors.note && <p className="invalid-feedback d-block">{errors.note}</p>}
// //                                     </div>

// //                                     {historyOpen && ruleId && <RuleHistoryPanel ruleId={ruleId} />}

// //                                     <div className="admin-rule-form-footer">
// //                                         <button type="button" className="btn-new" onClick={onClose} disabled={saving}>Cancel</button>
// //                                         <div className="admin-rule-form-footer-end">
// //                                             <button
// //                                                 type="button"
// //                                                 className={`admin-rule-form-history${historyOpen ? ' active' : ''}`}
// //                                                 onClick={() => setHistoryOpen((open) => !open)}
// //                                                 disabled={saving || !isEdit}
// //                                                 aria-expanded={historyOpen}
// //                                                 title={isEdit ? (historyOpen ? 'Hide history' : 'Show this rule\'s history') : 'History is available after the rule is saved'}
// //                                             >
// //                                                 <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
// //                                                     <path d="M2.5 8a5.5 5.5 0 1 0 1.7-4L2.5 5.5M2.5 2.5v3h3M8 5v3.2l2 1.3" />
// //                                                 </svg>
// //                                                 {historyOpen ? 'Hide history' : 'History'}
// //                                             </button>
// //                                             <button type="button" className="btn-new btn-new-bg" onClick={() => save()} disabled={saving}>
// //                                                 {saving ? 'Saving…' : 'Save'}
// //                                             </button>
// //                                         </div>
// //                                     </div>
// //                                 </>
// //                             )}
// //                         </div>
// //                     </div>
// //                 </div>
// //             </div>
// //             {replaceDefaultName !== null && (
// //                 <BaseModal
// //                     isOpen
// //                     onClose={() => setReplaceDefaultName(null)}
// //                     zIndex={1080}
// //                     closeOnBackdrop
// //                     closeOnEsc
// //                     showBackdrop
// //                     width="min(100vw, 420px)"
// //                     maxWidth="95vw"
// //                 >
// //                     <div className="admin-group-rule-modal admin-rule-confirm">
// //                         <div className="modal-dialog modal-dialog-centered">
// //                             <div className="modal-content">
// //                                 <div className="modal-header">
// //                                     <h5 className="modal-title modal-title-center">Change default rule?</h5>
// //                                 </div>
// //                                 <div className="modal-body admin-rule-confirm-body">
// //                                     <p className="admin-rule-confirm-text">
// //                                         A default rule already exists. Do you want to replace it with this rule?
// //                                     </p>
// //                                     <div className="admin-rule-form-footer">
// //                                         <button type="button" className="btn-new" onClick={() => setReplaceDefaultName(null)}>
// //                                             Cancel
// //                                         </button>
// //                                         <button
// //                                             type="button"
// //                                             className="btn-new btn-new-bg"
// //                                             onClick={() => {
// //                                                 setReplaceDefaultName(null);
// //                                                 save(true);
// //                                             }}
// //                                         >
// //                                             Replace rule
// //                                         </button>
// //                                     </div>
// //                                 </div>
// //                             </div>
// //                         </div>
// //                     </div>
// //                 </BaseModal>
// //             )}
// //         </BaseModal>
// //     );
// // };

// // export default RuleFormModal;


// import BaseModal from '@components/ui/BaseModal';
// import InteractiveIcon from '@components/ui/InteractiveIcon';
// import { showError, showSuccess } from '@components/ui/toast/toastNotification';
// import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
// import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
// import closeIcon from '@images/close-icon.svg';
// import closeIconHover from '@images/close-icon-hover.svg';
// import chevronDownIcon from '@images/chevron-down-icon.svg';
// import noteIcon from '@images/description-icon-16.svg';
// import memberIcon from '@images/add-pesion-icon.svg';
// import historyIcon from '@images/history-icon.svg';
// import historyIconHover from '@images/history-icon-hover.svg';
// import RuleHistoryPanel from './RuleHistoryPanel';
// import Select2Wrapper from '@components/ui/form/Select2Wrapper';
// import type { RuleSearchOption } from '@features/AdminAiRuleMail/RuleSearchSelect';
// import SimpleBar from 'simplebar-react';
// import { adminGetGroups, adminSearchAiGroupExcludeUsers } from '@services/adminService/adminService';
// import {
//     adminCreateRule,
//     adminDetectRuleIntent,
//     adminGetRule,
//     adminGetRules,
//     adminUpdateRule,
//     type RuleWritePayload,
// } from '@services/adminService/adminRuleService';
// import { useEffect, useLayoutEffect, useRef, useState } from 'react';
// import {
//     apiErrorMessage,
//     isSuccess,
//     readDetectedIntent,
//     readId,
//     readRule,
//     readRuleList,
//     RULE_NAME_MAX,
//     RULE_NOTE_MAX,
//     RULE_TEXT_MAX,
//     type AdminRule,
// } from './ruleModel';

// interface RuleFormModalProps {
//     /** Rule id to edit; null to create. */
//     ruleId: string | null;
//     onClose: () => void;
//     onSaved: () => void;
// }

// const SEARCH_DELAY_MS = 300;
// const USER_PREFIX = 'user:';
// const GROUP_PREFIX = 'group:';

// type FieldErrors = Partial<Record<'name' | 'rule' | 'note' | 'members', string>>;

// interface FormState {
//     name: string;
//     rule: string;
//     isDefault: boolean;
//     isActive: boolean;
//     note: string;
//     members: RuleSearchOption[];
// }

// const EMPTY_FORM: FormState = {
//     name: '',
//     rule: '',
//     isDefault: false,
//     isActive: true,
//     note: '',
//     members: [],
// };

// const userIdsOf = (members: RuleSearchOption[]) =>
//     members.filter((m) => m.id.startsWith(USER_PREFIX)).map((m) => m.id.slice(USER_PREFIX.length));
// const groupIdsOf = (members: RuleSearchOption[]) =>
//     members.filter((m) => m.id.startsWith(GROUP_PREFIX)).map((m) => m.id.slice(GROUP_PREFIX.length));

// const sameIds = (a: string[], b: string[]) => {
//     if (a.length !== b.length) return false;
//     const set = new Set(a);
//     return b.every((id) => set.has(id));
// };

// const formFromRule = (rule: AdminRule): FormState => ({
//     name: rule.name,
//     rule: rule.rule,
//     isDefault: rule.isDefault,
//     isActive: rule.isActive,
//     note: rule.note,
//     members: [
//         ...rule.members.users.map((user) => ({
//             id: `${USER_PREFIX}${user.id}`,
//             label: user.name,
//             detail: user.email || undefined,
//         })),
//         ...rule.members.groups.map((group) => ({
//             id: `${GROUP_PREFIX}${group.id}`,
//             label: group.name,
//             detail: `Group · ${group.memberCount} member${group.memberCount === 1 ? '' : 's'}`,
//         })),
//     ],
// });

// const RuleFormModal = ({ ruleId, onClose, onSaved }: RuleFormModalProps) => {
//     const isEdit = !!ruleId;
//     const [form, setForm] = useState<FormState>(EMPTY_FORM);
//     const [initial, setInitial] = useState<FormState | null>(null);
//     const [loading, setLoading] = useState(isEdit);
//     const [saving, setSaving] = useState(false);
//     const [errors, setErrors] = useState<FieldErrors>({});
//     /** Set while asking whether to replace the current default rule. */
//     const [replaceDefaultName, setReplaceDefaultName] = useState<string | null>(null);
//     const [historyOpen, setHistoryOpen] = useState(false);

//     const [intent, setIntent] = useState('');
//     const [intentLoading, setIntentLoading] = useState(false);
//     const [intentError, setIntentError] = useState('');
//     const lastDetectedRuleRef = useRef('');
//     const intentRequestRef = useRef(0);

//     const [intentExpanded, setIntentExpanded] = useState(false);
//     const ruleInputRef = useRef<HTMLTextAreaElement | null>(null);
//     /** True when the detected intent is longer than two lines. */
//     const [intentClipped, setIntentClipped] = useState(false);
//     const intentTextRef = useRef<HTMLParagraphElement | null>(null);

//     const [memberQuery, setMemberQuery] = useState('');
//     const [memberOptions, setMemberOptions] = useState<RuleSearchOption[]>([]);
//     const [memberLoading, setMemberLoading] = useState(false);

//     const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
//         setForm((current) => ({ ...current, [key]: value }));
//         if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
//     };

//     useEffect(() => {
//         if (!ruleId) return;
//         let cancelled = false;
//         const load = async () => {
//             setLoading(true);
//             const response = await adminGetRule(ruleId);
//             if (cancelled) return;
//             const rule = isSuccess(response) ? readRule(response) : null;
//             if (!rule) {
//                 showError(apiErrorMessage(response, 'The rule could not be loaded.'));
//                 onClose();
//                 return;
//             }
//             const next = formFromRule(rule);
//             setForm(next);
//             setInitial(next);
//             setIntent(rule.intentStatus === 'ready' ? rule.detectedIntent : '');
//             lastDetectedRuleRef.current = rule.intentStatus === 'ready' ? rule.rule : '';
//             setLoading(false);
//         };
//         load();
//         return () => {
//             cancelled = true;
//         };
//         // onClose is stable enough for a one-time load; re-running would refetch.
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [ruleId]);

//     // Users and groups for the member picker, searched together.
//     useEffect(() => {
//         if (form.isDefault) return;
//         let cancelled = false;
//         const handle = setTimeout(async () => {
//             setMemberLoading(true);
//             const search = memberQuery.trim() || undefined;
//             const [usersResponse, groupsResponse] = await Promise.all([
//                 adminSearchAiGroupExcludeUsers({ search, limit: 20 }),
//                 adminGetGroups({ search, page: 1, limit: 20 }),
//             ]);
//             if (cancelled) return;
//             const users = isSuccess(usersResponse) && Array.isArray(usersResponse?.data?.users)
//                 ? usersResponse.data.users
//                 : [];
//             const groupsData = groupsResponse?.data;
//             const groups = isSuccess(groupsResponse)
//                 ? (Array.isArray(groupsData?.groups) ? groupsData.groups : Array.isArray(groupsData) ? groupsData : [])
//                 : [];
//             const options: RuleSearchOption[] = [
//                 ...users
//                     .map((raw: any): RuleSearchOption | null => {
//                         const id = readId(raw) || (typeof raw?.userId === 'string' ? raw.userId : '');
//                         if (!id) return null;
//                         const name = typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : '';
//                         const email = typeof raw?.email === 'string' ? raw.email.trim() : '';
//                         return { id: `${USER_PREFIX}${id}`, label: name || email || 'User', detail: email || undefined };
//                     })
//                     .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
//                 ...groups
//                     .map((raw: any): RuleSearchOption | null => {
//                         const id = readId(raw);
//                         if (!id) return null;
//                         const count = Number(raw?.memberCount ?? raw?.membersCount ?? raw?.members?.length ?? 0) || 0;
//                         return {
//                             id: `${GROUP_PREFIX}${id}`,
//                             label: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Group',
//                             detail: `Group · ${count} member${count === 1 ? '' : 's'}`,
//                         };
//                     })
//                     .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
//             ];
//             setMemberOptions(options);
//             setMemberLoading(false);
//         }, SEARCH_DELAY_MS);
//         return () => {
//             cancelled = true;
//             clearTimeout(handle);
//         };
//     }, [memberQuery, form.isDefault]);

//     const detectIntent = async () => {
//         const text = form.rule.trim();
//         if (!text) {
//             setErrors((current) => ({ ...current, rule: 'Enter a rule first.' }));
//             return;
//         }
//         const requestId = ++intentRequestRef.current;
//         setIntentLoading(true);
//         setIntentError('');
//         const response = await adminDetectRuleIntent(text);
//         if (requestId !== intentRequestRef.current) return;
//         setIntentLoading(false);
//         const detected = isSuccess(response) ? readDetectedIntent(response) : '';
//         if (!detected) {
//             setIntent('');
//             setIntentError(apiErrorMessage(response, "Couldn't detect the intent. Try again."));
//             return;
//         }
//         lastDetectedRuleRef.current = text;
//         setIntent(detected);
//     };

//     const handleRuleBlur = () => {
//         const text = form.rule.trim();
//         if (!text || text === lastDetectedRuleRef.current || intentLoading) return;
//         detectIntent();
//     };

//     const validate = (): FieldErrors => {
//         const next: FieldErrors = {};
//         const name = form.name.trim();
//         const rule = form.rule.trim();
//         if (!name) next.name = 'Enter a rule name.';
//         else if (name.length > RULE_NAME_MAX) next.name = `Use ${RULE_NAME_MAX} characters or fewer.`;
//         if (!rule) next.rule = 'Enter the rule.';
//         else if (rule.length > RULE_TEXT_MAX) next.rule = `Use ${RULE_TEXT_MAX} characters or fewer.`;
//         if (form.note.trim().length > RULE_NOTE_MAX) next.note = `Use ${RULE_NOTE_MAX} characters or fewer.`;
//         if (!form.isDefault && form.members.length === 0) next.members = 'Add at least one member or group.';
//         return next;
//     };

//     const buildPayload = (): RuleWritePayload => {
//         const full: RuleWritePayload = {
//             name: form.name.trim(),
//             rule: form.rule.trim(),
//             isDefault: form.isDefault,
//             memberIds: form.isDefault ? [] : userIdsOf(form.members),
//             groupIds: form.isDefault ? [] : groupIdsOf(form.members),
//             note: form.note.trim(),
//         };
//         if (!isEdit || !initial) return full;

//         // Edit: send only the fields that changed.
//         const changed: RuleWritePayload = {};
//         if (full.name !== initial.name.trim()) changed.name = full.name;
//         if (full.rule !== initial.rule.trim()) changed.rule = full.rule;
//         if (full.isDefault !== initial.isDefault) changed.isDefault = full.isDefault;
//         if (full.note !== initial.note.trim()) changed.note = full.note;
//         if (form.isActive !== initial.isActive) changed.isActive = form.isActive;
//         const initialUsers = initial.isDefault ? [] : userIdsOf(initial.members);
//         const initialGroups = initial.isDefault ? [] : groupIdsOf(initial.members);
//         if (!sameIds(full.memberIds ?? [], initialUsers)) changed.memberIds = full.memberIds;
//         if (!sameIds(full.groupIds ?? [], initialGroups)) changed.groupIds = full.groupIds;
//         return changed;
//     };

//     /** Name of another rule that is currently the default, or null. */
//     const findOtherDefault = async (): Promise<string | null> => {
//         const response = await adminGetRules({ isDefault: true, limit: 1 });
//         // If the check fails, save anyway: the server still swaps the default safely
//         // and the success toast names the rule it replaced.
//         if (!isSuccess(response)) return null;
//         const current = readRuleList(response).rules.find((rule) => rule.id !== ruleId);
//         return current ? (current.name || 'Another rule') : null;
//     };

//     const save = async (confirmedReplace = false) => {
//         const nextErrors = validate();
//         setErrors(nextErrors);
//         if (Object.values(nextErrors).some(Boolean)) return;

//         const payload = buildPayload();
//         if (isEdit && Object.keys(payload).length === 0) {
//             onClose();
//             return;
//         }

//         setSaving(true);
//         try {
//             const becomingDefault = form.isDefault && (!isEdit || !initial?.isDefault);
//             if (becomingDefault && !confirmedReplace) {
//                 const otherDefault = await findOtherDefault();
//                 if (otherDefault) {
//                     setReplaceDefaultName(otherDefault);
//                     return;
//                 }
//             }

//             const response = isEdit && ruleId
//                 ? await adminUpdateRule(ruleId, payload)
//                 : await adminCreateRule(payload);
//             if (!isSuccess(response)) {
//                 const message = apiErrorMessage(response, 'The rule could not be saved.');
//                 // 409 is either a duplicate name, or another admin made a rule the default at the same time.
//                 const isDefaultConflict = /default/i.test(message);
//                 if (Number(response?.statusCode) === 409 && !isDefaultConflict) {
//                     setErrors((current) => ({ ...current, name: message }));
//                 } else {
//                     showError(message);
//                 }
//                 return;
//             }
//             const data = response?.data ?? {};
//             const replaced = data.replacedDefault && typeof data.replacedDefault === 'object' ? data.replacedDefault : null;
//             const serverToast = typeof data.message === 'string' && data.message.trim() ? data.message.trim() : '';
//             const baseToast = isEdit ? 'Rule updated' : 'Rule created';
//             showSuccess(
//                 serverToast
//                 || (replaced?.name ? `${baseToast}. It replaces "${replaced.name}" as the default rule.` : baseToast),
//             );
//             onSaved();
//             onClose();
//         } finally {
//             setSaving(false);
//         }
//     };

//     const ruleChanged = form.rule.trim() !== lastDetectedRuleRef.current;
//     const showIntent = intentLoading || !!intent || !!intentError;
//     const showRuleCount = form.rule.length > RULE_TEXT_MAX * 0.8;

//     // The rule box starts as one line and grows with its text.
//     useLayoutEffect(() => {
//         const el = ruleInputRef.current;
//         if (!el) return;
//         el.style.height = 'auto';
//         el.style.height = `${el.scrollHeight}px`;
//     }, [form.rule, loading]);

//     // The expand chevron is shown only when the text does not fit.
//     useLayoutEffect(() => {
//         const el = intentTextRef.current;
//         if (!el || intentExpanded) return;
//         setIntentClipped(el.scrollHeight > el.clientHeight + 1);
//     }, [intent, intentLoading, intentExpanded, loading]);

//     const removeMember = (id: string) => update('members', form.members.filter((m) => m.id !== id));

//     // Selected members stay in the list so their names survive a new search.
//     const knownMembers = new Map([...memberOptions, ...form.members].map((m) => [m.id, m]));
//     const memberSelectOptions = Array.from(knownMembers.values()).map((m) => ({
//         value: m.id,
//         name: m.label,
//         email: m.detail,
//     }));
//     const changeMembers = (ids: string[]) =>
//         update('members', ids.map((id) => knownMembers.get(id)).filter((m): m is RuleSearchOption => !!m));

//     // History opens below the note, so bring it into view while it loads.
//     const historyRef = useRef<HTMLDivElement | null>(null);
//     useEffect(() => {
//         const el = historyRef.current;
//         const scroller = el?.parentElement;
//         if (!historyOpen || !el || !scroller) return;
//         const observer = new ResizeObserver(() => scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' }));
//         observer.observe(el);
//         const stop = setTimeout(() => observer.disconnect(), 1500);
//         return () => {
//             clearTimeout(stop);
//             observer.disconnect();
//         };
//     }, [historyOpen]);

//     return (
//         <BaseModal
//             isOpen
//             onClose={saving ? () => undefined : onClose}
//             zIndex={1070}
//             closeOnBackdrop={!saving}
//             closeOnEsc={!saving}
//             draggable
//             showBackdrop
//             dragHandleSelector=".drag-handle"
//             width="min(100vw, 640px)"
//             maxWidth="95vw"
//         >
//             <div className="admin-group-rule-modal admin-rule-form-modal">
//                 <div className="modal-dialog modal-dialog-centered">
//                     <div className="modal-content">
//                         <div className="modal-header drag-handle">
//                             <button type="button" className="expand-btn btn hover-link icon-hover-effect drag-handle-btn">
//                                 <InteractiveIcon
//                                     defaultIcon={arrowPointingOutIcon}
//                                     hoverIcon={arrowPointingOutIconHover}
//                                     activeIcon=""
//                                     isActive={false}
//                                     alt=""
//                                     className="interactive-icon hover-image"
//                                     renderAs="img"
//                                     tooltip="Move"
//                                 />
//                             </button>
//                             <h5 className="modal-title modal-title-center">{isEdit ? 'Edit Rule' : 'Add Rule'}</h5>
//                             <button type="button" className="btn-close hover-link btn icon-hover-effect" onClick={onClose} disabled={saving} aria-label="Close">
//                                 <InteractiveIcon
//                                     defaultIcon={closeIcon}
//                                     hoverIcon={closeIconHover}
//                                     activeIcon=""
//                                     isActive={false}
//                                     alt=""
//                                     className="interactive-icon hover-image"
//                                     renderAs="img"
//                                     tooltip="Close"
//                                 />
//                             </button>
//                         </div>
//                         <div className="modal-body admin-rule-form">
//                             {loading ? (
//                                 <p className="admin-rule-form-status">Loading rule…</p>
//                             ) : (
//                                 <>
//                                     <div className="form-group form-row admin-rule-form-field">
//                                         <label className="control-label" htmlFor="rule-name">Rule Name</label>
//                                         <input
//                                             id="rule-name"
//                                             className={`form-control${errors.name ? ' is-invalid' : ''}`}
//                                             value={form.name}
//                                             maxLength={RULE_NAME_MAX}
//                                             placeholder="Add name"
//                                             onChange={(event) => update('name', event.target.value)}
//                                         />
//                                         {errors.name && <p className="invalid-feedback d-block">{errors.name}</p>}
//                                     </div>

//                                     <div className="form-group form-row admin-rule-form-field">
//                                         <label className="control-label" htmlFor="rule-text">Rule</label>
//                                         <textarea
//                                             id="rule-text"
//                                             ref={ruleInputRef}
//                                             rows={1}
//                                             className={`form-control admin-ai-rule-prompt admin-rule-form-rule${errors.rule ? ' is-invalid' : ''}`}
//                                             maxLength={RULE_TEXT_MAX}
//                                             placeholder="Add rule"
//                                             value={form.rule}
//                                             onChange={(event) => update('rule', event.target.value.slice(0, RULE_TEXT_MAX))}
//                                             onBlur={handleRuleBlur}
//                                         />
//                                         {showRuleCount && (
//                                             <span className="admin-rule-form-count">{form.rule.length}/{RULE_TEXT_MAX}</span>
//                                         )}
//                                         {errors.rule && <p className="invalid-feedback d-block">{errors.rule}</p>}
//                                     </div>

//                                     {showIntent && (
//                                         <div className={`admin-rule-intent-box${intentError ? ' is-error' : ''}${intentExpanded ? ' is-expanded' : ''}${intentLoading ? ' is-loading' : ''}${intentClipped ? ' is-clipped' : ''}`} aria-busy={intentLoading}>
//                                            <svg className="admin-rule-intent-box-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
//                                                 <path d="M5.31332 14.1984L3.04821 13.305C2.31727 13.0167 2.31727 11.9823 3.0482 11.694L5.31332 10.8007C5.53648 10.7127 5.71312 10.536 5.80114 10.3128L6.69449 8.04768C6.98277 7.31676 8.01722 7.31676 8.30551 8.04768L9.19883 10.3128C9.28683 10.536 9.4635 10.7127 9.68667 10.8007L11.9518 11.694C12.6827 11.9823 12.6827 13.0167 11.9518 13.305L9.68667 14.1984C9.4635 14.2864 9.28683 14.463 9.19883 14.6862L8.30551 16.9513C8.01723 17.6822 6.98277 17.6822 6.69449 16.9513L5.80114 14.6862C5.71313 14.463 5.53648 14.2864 5.31332 14.1984Z" fill="#0073B6"/>
//                                                 <path d="M12.8147 6.92636L11.1231 6.2592C10.7363 6.1067 10.7363 5.5592 11.1231 5.4067L12.8147 4.73953C12.9328 4.69295 13.0263 4.59945 13.0729 4.48136L13.7401 2.7897C13.8926 2.40295 14.4401 2.40295 14.5926 2.7897L15.2597 4.48136C15.3063 4.59945 15.3998 4.69295 15.5179 4.73953L17.2096 5.4067C17.5963 5.5592 17.5963 6.1067 17.2096 6.2592L15.5179 6.92636C15.3998 6.97295 15.3063 7.06645 15.2597 7.18453L14.5926 8.8762C14.4401 9.26295 13.8926 9.26295 13.7401 8.8762L13.0729 7.18453C13.0263 7.06645 12.9328 6.97295 12.8147 6.92636Z" fill="#0073B6"/>
//                                             </svg>

//                                             <div className="admin-rule-intent-box-content">
//                                                 <span className="admin-rule-intent-box-label">Detected intent</span>
//                                                 {intentLoading ? (
//                                                     <div className="admin-rule-intent-box-loader" role="status" aria-label="Reading the rule">
//                                                         <span />
//                                                         <span />
//                                                     </div>
//                                                 ) : (
//                                                     <p ref={intentTextRef} className="admin-rule-intent-box-text">
//                                                         {intentError || intent}
//                                                     </p>
//                                                 )}
//                                                 {!intentLoading && (intentError || (intent && ruleChanged)) && (
//                                                     <p className="admin-rule-intent-box-hint">
//                                                         {intentError ? '' : 'The rule changed. '}
//                                                         <button type="button" className="admin-rule-link-btn" onClick={detectIntent}>
//                                                             {intentError ? 'Try again' : 'Detect again'}
//                                                         </button>
//                                                     </p>
//                                                 )}
//                                             </div>
//                                             {!intentLoading && !intentError && (intentClipped || intentExpanded) && (
//                                                 <button
//                                                     type="button"
//                                                     className="admin-rule-intent-box-toggle"
//                                                     onClick={() => setIntentExpanded((open) => !open)}
//                                                     aria-expanded={intentExpanded}
//                                                     aria-label={intentExpanded ? 'Show less' : 'Show more'}
//                                                 >
//                                                     <img src={chevronDownIcon} alt="" />
//                                                 </button>
//                                             )}
//                                         </div>
//                                     )}

//                                     <div className="admin-rule-form-options">
//                                         <div className="admin-rule-form-check">
//                                             <div className="blue checkbox-custom table-check">
//                                                 <input
//                                                     type="checkbox"
//                                                     id="rule-default"
//                                                     className="list-child"
//                                                     checked={form.isDefault}
//                                                     onChange={(event) => update('isDefault', event.target.checked)}
//                                                 />
//                                                 <label htmlFor="rule-default" className="label-text" />
//                                             </div>
//                                             <label htmlFor="rule-default" className="admin-rule-form-check-label">
//                                                 Default Rule <span className="admin-rule-form-check-hint">(Apply this rule to all members.)</span>
//                                             </label>
//                                         </div>
//                                         {/* {isEdit && (
//                                             <div className="admin-rule-form-check">
//                                                 <div className="blue checkbox-custom table-check">
//                                                     <input
//                                                         type="checkbox"
//                                                         id="rule-active"
//                                                         className="list-child"
//                                                         checked={form.isActive}
//                                                         onChange={(event) => update('isActive', event.target.checked)}
//                                                     />
//                                                     <label htmlFor="rule-active" className="label-text" />
//                                                 </div>
//                                                 <label htmlFor="rule-active" className="admin-rule-form-check-label">Active</label>
//                                             </div>
//                                         )} */}
//                                     </div>

//                                     {!form.isDefault && (
//                                         <div className="form-group form-row select2-profile admin-rule-form-field">
//                                             <label className="control-label">Members</label>
//                                             <div className="input-control">
//                                                 <div className="input-icon-add">
//                                                     <img src={memberIcon} alt="" width={16} height={16} className="input-icon-1" />
//                                                     <Select2Wrapper
//                                                         value={form.members.map((m) => m.id)}
//                                                         onChange={changeMembers}
//                                                         options={memberSelectOptions}
//                                                         onInputChange={setMemberQuery}
//                                                         onClose={() => setMemberQuery('')}
//                                                         isLoading={memberLoading}
//                                                         placeholder="Add members"
//                                                         isMulti={true}
//                                                         isModal={true}
//                                                         keepOptionValue
//                                                         hideSelectedValues
//                                                     />
//                                                 </div>
//                                             </div>
//                                             {form.members.length > 0 && (
//                                                 <SimpleBar className="admin-rule-member-scroll" autoHide={false}>
//                                                     <ul className="admin-rule-member-list">
//                                                         {form.members.map((member) => (
//                                                             <li key={member.id} className="admin-rule-member-list-item">
//                                                                 <span className="admin-rule-member-list-name">
//                                                                     {member.label}{member.detail && member.detail !== member.label ? ':' : ''}
//                                                                 </span>
//                                                                 {member.detail && member.detail !== member.label && (
//                                                                     <span className="admin-rule-member-list-detail">{member.detail}</span>
//                                                                 )}
//                                                                 <button
//                                                                     type="button"
//                                                                     className="admin-rule-member-list-remove"
//                                                                     onClick={() => removeMember(member.id)}
//                                                                     aria-label={`Remove ${member.label}`}
//                                                                 >
//                                                                     <img src={closeIcon} alt="" />
//                                                                 </button>
//                                                             </li>
//                                                         ))}
//                                                     </ul>
//                                                 </SimpleBar>
//                                             )}
//                                             {errors.members && <p className="invalid-feedback d-block">{errors.members}</p>}
//                                         </div>
//                                     )}

//                                     <div className="form-group form-row admin-rule-form-field">
//                                         <label className="control-label" htmlFor="rule-note">Note</label>
//                                         <div className="admin-rule-form-note">
//                                             <img src={noteIcon} alt="" className="admin-rule-form-note-icon" />
//                                             <textarea
//                                                 id="rule-note"
//                                                 className={`form-control admin-ai-rule-prompt admin-rule-form-note-input${errors.note ? ' is-invalid' : ''}`}
//                                                 rows={3}
//                                                 maxLength={RULE_NOTE_MAX}
//                                                 placeholder="Add a note"
//                                                 value={form.note}
//                                                 onChange={(event) => update('note', event.target.value.slice(0, RULE_NOTE_MAX))}
//                                             />
//                                         </div>
//                                         {errors.note && <p className="invalid-feedback d-block">{errors.note}</p>}
//                                     </div>

//                                     {historyOpen && ruleId && (
//                                         <div ref={historyRef}>
//                                             <RuleHistoryPanel ruleId={ruleId} />
//                                         </div>
//                                     )}

//                                     <div className="admin-rule-form-footer">
//                                         <button type="button" className="btn-new" onClick={onClose} disabled={saving}>Cancel</button>
//                                         <div className="admin-rule-form-footer-end">
//                                             <button
//                                                 type="button"
//                                                 className={`admin-rule-form-history${historyOpen ? ' active' : ''}`}
//                                                 onClick={() => setHistoryOpen((open) => !open)}
//                                                 disabled={saving || !isEdit}
//                                                 aria-expanded={historyOpen}
//                                                 title={isEdit ? (historyOpen ? 'Hide history' : 'Show this rule\'s history') : 'History is available after the rule is saved'}
//                                             >
//                                                  <InteractiveIcon
//                                                     defaultIcon={historyIcon}
//                                                     hoverIcon={historyIconHover}
//                                                     activeIcon=""
//                                                     isActive={false}
//                                                     alt=""
//                                                     className="interactive-icon"
//                                                     renderAs="img"
//                                                 />
//                                                 {historyOpen ? 'Hide history' : 'History'}
//                                             </button>
//                                             <button type="button" className="btn-new btn-new-bg" onClick={() => save()} disabled={saving}>
//                                                 {saving ? 'Saving…' : 'Save'}
//                                             </button>
//                                         </div>
//                                     </div>
//                                 </>
//                             )}
//                         </div>
//                     </div>
//                 </div>
//             </div>
//             {replaceDefaultName !== null && (
//                 <BaseModal
//                     isOpen
//                     onClose={() => setReplaceDefaultName(null)}
//                     zIndex={1080}
//                     closeOnBackdrop
//                     closeOnEsc
//                     showBackdrop
//                     width="min(100vw, 420px)"
//                     maxWidth="95vw"
//                 >
//                     <div className="admin-group-rule-modal admin-rule-confirm">
//                         <div className="modal-dialog modal-dialog-centered">
//                             <div className="modal-content">
//                                 <div className="modal-header">
//                                     <h5 className="modal-title modal-title-center">Change default rule?</h5>
//                                 </div>
//                                 <div className="modal-body admin-rule-confirm-body">
//                                     <p className="admin-rule-confirm-text">
//                                         A default rule already exists. Do you want to replace it with this rule?
//                                     </p>
//                                     <div className="admin-rule-form-footer">
//                                         <button type="button" className="btn-new" onClick={() => setReplaceDefaultName(null)}>
//                                             Cancel
//                                         </button>
//                                         <button
//                                             type="button"
//                                             className="btn-new btn-new-bg"
//                                             onClick={() => {
//                                                 setReplaceDefaultName(null);
//                                                 save(true);
//                                             }}
//                                         >
//                                             Replace rule
//                                         </button>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </BaseModal>
//             )}
//         </BaseModal>
//     );
// };

// export default RuleFormModal;



// // import BaseModal from '@components/ui/BaseModal';
// // import InteractiveIcon from '@components/ui/InteractiveIcon';
// // import { showError, showSuccess } from '@components/ui/toast/toastNotification';
// // import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
// // import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
// // import closeIcon from '@images/close-icon.svg';
// // import closeIconHover from '@images/close-icon-hover.svg';
// // import chevronDownIcon from '@images/chevron-down-icon.svg';
// // import noteIcon from '@images/menu-icon.svg';
// // import memberIcon from '@images/profile-icon.svg';
// // import RuleHistoryPanel from './RuleHistoryPanel';
// // import RuleSearchSelect, { type RuleSearchOption } from '@features/AdminAiRuleMail/RuleSearchSelect';
// // import { adminGetGroups, adminSearchAiGroupExcludeUsers } from '@services/adminService/adminService';
// // import {
// //     adminCreateRule,
// //     adminDetectRuleIntent,
// //     adminGetRule,
// //     adminGetRules,
// //     adminUpdateRule,
// //     type RuleWritePayload,
// // } from '@services/adminService/adminRuleService';
// // import { useEffect, useLayoutEffect, useRef, useState } from 'react';
// // import {
// //     apiErrorMessage,
// //     isSuccess,
// //     readDetectedIntent,
// //     readId,
// //     readRule,
// //     readRuleList,
// //     RULE_NAME_MAX,
// //     RULE_NOTE_MAX,
// //     RULE_TEXT_MAX,
// //     type AdminRule,
// // } from './ruleModel';

// // interface RuleFormModalProps {
// //     /** Rule id to edit; null to create. */
// //     ruleId: string | null;
// //     onClose: () => void;
// //     onSaved: () => void;
// // }

// // const SEARCH_DELAY_MS = 300;
// // const USER_PREFIX = 'user:';
// // const GROUP_PREFIX = 'group:';

// // type FieldErrors = Partial<Record<'name' | 'rule' | 'note' | 'members', string>>;

// // interface FormState {
// //     name: string;
// //     rule: string;
// //     isDefault: boolean;
// //     isActive: boolean;
// //     note: string;
// //     members: RuleSearchOption[];
// // }

// // const EMPTY_FORM: FormState = {
// //     name: '',
// //     rule: '',
// //     isDefault: false,
// //     isActive: true,
// //     note: '',
// //     members: [],
// // };

// // const userIdsOf = (members: RuleSearchOption[]) =>
// //     members.filter((m) => m.id.startsWith(USER_PREFIX)).map((m) => m.id.slice(USER_PREFIX.length));
// // const groupIdsOf = (members: RuleSearchOption[]) =>
// //     members.filter((m) => m.id.startsWith(GROUP_PREFIX)).map((m) => m.id.slice(GROUP_PREFIX.length));

// // const sameIds = (a: string[], b: string[]) => {
// //     if (a.length !== b.length) return false;
// //     const set = new Set(a);
// //     return b.every((id) => set.has(id));
// // };

// // const formFromRule = (rule: AdminRule): FormState => ({
// //     name: rule.name,
// //     rule: rule.rule,
// //     isDefault: rule.isDefault,
// //     isActive: rule.isActive,
// //     note: rule.note,
// //     members: [
// //         ...rule.members.users.map((user) => ({
// //             id: `${USER_PREFIX}${user.id}`,
// //             label: user.name,
// //             detail: user.email || undefined,
// //         })),
// //         ...rule.members.groups.map((group) => ({
// //             id: `${GROUP_PREFIX}${group.id}`,
// //             label: group.name,
// //             detail: `Group · ${group.memberCount} member${group.memberCount === 1 ? '' : 's'}`,
// //         })),
// //     ],
// // });

// // const RuleFormModal = ({ ruleId, onClose, onSaved }: RuleFormModalProps) => {
// //     const isEdit = !!ruleId;
// //     const [form, setForm] = useState<FormState>(EMPTY_FORM);
// //     const [initial, setInitial] = useState<FormState | null>(null);
// //     const [loading, setLoading] = useState(isEdit);
// //     const [saving, setSaving] = useState(false);
// //     const [errors, setErrors] = useState<FieldErrors>({});
// //     /** Set while asking whether to replace the current default rule. */
// //     const [replaceDefaultName, setReplaceDefaultName] = useState<string | null>(null);
// //     const [historyOpen, setHistoryOpen] = useState(false);

// //     const [intent, setIntent] = useState('');
// //     const [intentLoading, setIntentLoading] = useState(false);
// //     const [intentError, setIntentError] = useState('');
// //     const lastDetectedRuleRef = useRef('');
// //     const intentRequestRef = useRef(0);

// //     const [intentExpanded, setIntentExpanded] = useState(false);
// //     const ruleInputRef = useRef<HTMLTextAreaElement | null>(null);

// //     const [memberQuery, setMemberQuery] = useState('');
// //     const [memberOptions, setMemberOptions] = useState<RuleSearchOption[]>([]);
// //     const [memberLoading, setMemberLoading] = useState(false);

// //     const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
// //         setForm((current) => ({ ...current, [key]: value }));
// //         if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
// //     };

// //     useEffect(() => {
// //         if (!ruleId) return;
// //         let cancelled = false;
// //         const load = async () => {
// //             setLoading(true);
// //             const response = await adminGetRule(ruleId);
// //             if (cancelled) return;
// //             const rule = isSuccess(response) ? readRule(response) : null;
// //             if (!rule) {
// //                 showError(apiErrorMessage(response, 'The rule could not be loaded.'));
// //                 onClose();
// //                 return;
// //             }
// //             const next = formFromRule(rule);
// //             setForm(next);
// //             setInitial(next);
// //             setIntent(rule.intentStatus === 'ready' ? rule.detectedIntent : '');
// //             lastDetectedRuleRef.current = rule.intentStatus === 'ready' ? rule.rule : '';
// //             setLoading(false);
// //         };
// //         load();
// //         return () => {
// //             cancelled = true;
// //         };
// //         // onClose is stable enough for a one-time load; re-running would refetch.
// //         // eslint-disable-next-line react-hooks/exhaustive-deps
// //     }, [ruleId]);

// //     // Users and groups for the member picker, searched together.
// //     useEffect(() => {
// //         if (form.isDefault) return;
// //         let cancelled = false;
// //         const handle = setTimeout(async () => {
// //             setMemberLoading(true);
// //             const search = memberQuery.trim() || undefined;
// //             const [usersResponse, groupsResponse] = await Promise.all([
// //                 adminSearchAiGroupExcludeUsers({ search, limit: 20 }),
// //                 adminGetGroups({ search, page: 1, limit: 20 }),
// //             ]);
// //             if (cancelled) return;
// //             const users = isSuccess(usersResponse) && Array.isArray(usersResponse?.data?.users)
// //                 ? usersResponse.data.users
// //                 : [];
// //             const groupsData = groupsResponse?.data;
// //             const groups = isSuccess(groupsResponse)
// //                 ? (Array.isArray(groupsData?.groups) ? groupsData.groups : Array.isArray(groupsData) ? groupsData : [])
// //                 : [];
// //             const options: RuleSearchOption[] = [
// //                 ...users
// //                     .map((raw: any): RuleSearchOption | null => {
// //                         const id = readId(raw) || (typeof raw?.userId === 'string' ? raw.userId : '');
// //                         if (!id) return null;
// //                         const name = typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : '';
// //                         const email = typeof raw?.email === 'string' ? raw.email.trim() : '';
// //                         return { id: `${USER_PREFIX}${id}`, label: name || email || 'User', detail: email || undefined };
// //                     })
// //                     .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
// //                 ...groups
// //                     .map((raw: any): RuleSearchOption | null => {
// //                         const id = readId(raw);
// //                         if (!id) return null;
// //                         const count = Number(raw?.memberCount ?? raw?.membersCount ?? raw?.members?.length ?? 0) || 0;
// //                         return {
// //                             id: `${GROUP_PREFIX}${id}`,
// //                             label: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Group',
// //                             detail: `Group · ${count} member${count === 1 ? '' : 's'}`,
// //                         };
// //                     })
// //                     .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
// //             ];
// //             setMemberOptions(options);
// //             setMemberLoading(false);
// //         }, SEARCH_DELAY_MS);
// //         return () => {
// //             cancelled = true;
// //             clearTimeout(handle);
// //         };
// //     }, [memberQuery, form.isDefault]);

// //     const detectIntent = async () => {
// //         const text = form.rule.trim();
// //         if (!text) {
// //             setErrors((current) => ({ ...current, rule: 'Enter a rule first.' }));
// //             return;
// //         }
// //         const requestId = ++intentRequestRef.current;
// //         setIntentLoading(true);
// //         setIntentError('');
// //         const response = await adminDetectRuleIntent(text);
// //         if (requestId !== intentRequestRef.current) return;
// //         setIntentLoading(false);
// //         const detected = isSuccess(response) ? readDetectedIntent(response) : '';
// //         if (!detected) {
// //             setIntent('');
// //             setIntentError(apiErrorMessage(response, "Couldn't detect the intent. Try again."));
// //             return;
// //         }
// //         lastDetectedRuleRef.current = text;
// //         setIntent(detected);
// //     };

// //     const handleRuleBlur = () => {
// //         const text = form.rule.trim();
// //         if (!text || text === lastDetectedRuleRef.current || intentLoading) return;
// //         detectIntent();
// //     };

// //     const validate = (): FieldErrors => {
// //         const next: FieldErrors = {};
// //         const name = form.name.trim();
// //         const rule = form.rule.trim();
// //         if (!name) next.name = 'Enter a rule name.';
// //         else if (name.length > RULE_NAME_MAX) next.name = `Use ${RULE_NAME_MAX} characters or fewer.`;
// //         if (!rule) next.rule = 'Enter the rule.';
// //         else if (rule.length > RULE_TEXT_MAX) next.rule = `Use ${RULE_TEXT_MAX} characters or fewer.`;
// //         if (form.note.trim().length > RULE_NOTE_MAX) next.note = `Use ${RULE_NOTE_MAX} characters or fewer.`;
// //         if (!form.isDefault && form.members.length === 0) next.members = 'Add at least one member or group.';
// //         return next;
// //     };

// //     const buildPayload = (): RuleWritePayload => {
// //         const full: RuleWritePayload = {
// //             name: form.name.trim(),
// //             rule: form.rule.trim(),
// //             isDefault: form.isDefault,
// //             memberIds: form.isDefault ? [] : userIdsOf(form.members),
// //             groupIds: form.isDefault ? [] : groupIdsOf(form.members),
// //             note: form.note.trim(),
// //         };
// //         if (!isEdit || !initial) return full;

// //         // Edit: send only the fields that changed.
// //         const changed: RuleWritePayload = {};
// //         if (full.name !== initial.name.trim()) changed.name = full.name;
// //         if (full.rule !== initial.rule.trim()) changed.rule = full.rule;
// //         if (full.isDefault !== initial.isDefault) changed.isDefault = full.isDefault;
// //         if (full.note !== initial.note.trim()) changed.note = full.note;
// //         if (form.isActive !== initial.isActive) changed.isActive = form.isActive;
// //         const initialUsers = initial.isDefault ? [] : userIdsOf(initial.members);
// //         const initialGroups = initial.isDefault ? [] : groupIdsOf(initial.members);
// //         if (!sameIds(full.memberIds ?? [], initialUsers)) changed.memberIds = full.memberIds;
// //         if (!sameIds(full.groupIds ?? [], initialGroups)) changed.groupIds = full.groupIds;
// //         return changed;
// //     };

// //     /** Name of another rule that is currently the default, or null. */
// //     const findOtherDefault = async (): Promise<string | null> => {
// //         const response = await adminGetRules({ isDefault: true, limit: 1 });
// //         // If the check fails, save anyway: the server still swaps the default safely
// //         // and the success toast names the rule it replaced.
// //         if (!isSuccess(response)) return null;
// //         const current = readRuleList(response).rules.find((rule) => rule.id !== ruleId);
// //         return current ? (current.name || 'Another rule') : null;
// //     };

// //     const save = async (confirmedReplace = false) => {
// //         const nextErrors = validate();
// //         setErrors(nextErrors);
// //         if (Object.values(nextErrors).some(Boolean)) return;

// //         const payload = buildPayload();
// //         if (isEdit && Object.keys(payload).length === 0) {
// //             onClose();
// //             return;
// //         }

// //         setSaving(true);
// //         try {
// //             const becomingDefault = form.isDefault && (!isEdit || !initial?.isDefault);
// //             if (becomingDefault && !confirmedReplace) {
// //                 const otherDefault = await findOtherDefault();
// //                 if (otherDefault) {
// //                     setReplaceDefaultName(otherDefault);
// //                     return;
// //                 }
// //             }

// //             const response = isEdit && ruleId
// //                 ? await adminUpdateRule(ruleId, payload)
// //                 : await adminCreateRule(payload);
// //             if (!isSuccess(response)) {
// //                 const message = apiErrorMessage(response, 'The rule could not be saved.');
// //                 // 409 is either a duplicate name, or another admin made a rule the default at the same time.
// //                 const isDefaultConflict = /default/i.test(message);
// //                 if (Number(response?.statusCode) === 409 && !isDefaultConflict) {
// //                     setErrors((current) => ({ ...current, name: message }));
// //                 } else {
// //                     showError(message);
// //                 }
// //                 return;
// //             }
// //             const data = response?.data ?? {};
// //             const replaced = data.replacedDefault && typeof data.replacedDefault === 'object' ? data.replacedDefault : null;
// //             const serverToast = typeof data.message === 'string' && data.message.trim() ? data.message.trim() : '';
// //             const baseToast = isEdit ? 'Rule updated' : 'Rule created';
// //             showSuccess(
// //                 serverToast
// //                 || (replaced?.name ? `${baseToast}. It replaces "${replaced.name}" as the default rule.` : baseToast),
// //             );
// //             onSaved();
// //             onClose();
// //         } finally {
// //             setSaving(false);
// //         }
// //     };

// //     const ruleChanged = form.rule.trim() !== lastDetectedRuleRef.current;
// //     const showIntent = intentLoading || !!intent || !!intentError;
// //     const showRuleCount = form.rule.length > RULE_TEXT_MAX * 0.8;

// //     // The rule box starts as one line and grows with its text.
// //     useLayoutEffect(() => {
// //         const el = ruleInputRef.current;
// //         if (!el) return;
// //         el.style.height = 'auto';
// //         el.style.height = `${el.scrollHeight}px`;
// //     }, [form.rule, loading]);

// //     const removeMember = (id: string) => update('members', form.members.filter((m) => m.id !== id));

// //     return (
// //         <BaseModal
// //             isOpen
// //             onClose={saving ? () => undefined : onClose}
// //             zIndex={1070}
// //             closeOnBackdrop={!saving}
// //             closeOnEsc={!saving}
// //             draggable
// //             showBackdrop
// //             dragHandleSelector=".drag-handle"
// //             width="min(100vw, 620px)"
// //             maxWidth="95vw"
// //         >
// //             <div className="admin-group-rule-modal admin-rule-form-modal">
// //                 <div className="modal-dialog modal-dialog-centered">
// //                     <div className="modal-content">
// //                         <div className="modal-header drag-handle">
// //                             <button type="button" className="expand-btn btn hover-link icon-hover-effect drag-handle-btn">
// //                                 <InteractiveIcon
// //                                     defaultIcon={arrowPointingOutIcon}
// //                                     hoverIcon={arrowPointingOutIconHover}
// //                                     activeIcon=""
// //                                     isActive={false}
// //                                     alt=""
// //                                     className="interactive-icon hover-image"
// //                                     renderAs="img"
// //                                     tooltip="Move"
// //                                 />
// //                             </button>
// //                             <h5 className="modal-title modal-title-center">{isEdit ? 'Edit Rule' : 'Add Rule'}</h5>
// //                             <button type="button" className="btn-close hover-link btn icon-hover-effect" onClick={onClose} disabled={saving} aria-label="Close">
// //                                 <InteractiveIcon
// //                                     defaultIcon={closeIcon}
// //                                     hoverIcon={closeIconHover}
// //                                     activeIcon=""
// //                                     isActive={false}
// //                                     alt=""
// //                                     className="interactive-icon hover-image"
// //                                     renderAs="img"
// //                                     tooltip="Close"
// //                                 />
// //                             </button>
// //                         </div>
// //                         <div className="modal-body admin-rule-form">
// //                             {loading ? (
// //                                 <p className="admin-rule-form__status">Loading rule…</p>
// //                             ) : (
// //                                 <>
// //                                     <div className="form-group form-row admin-rule-form__field">
// //                                         <label className="control-label" htmlFor="rule-name">Rule Name</label>
// //                                         <input
// //                                             id="rule-name"
// //                                             className={`form-control${errors.name ? ' is-invalid' : ''}`}
// //                                             value={form.name}
// //                                             maxLength={RULE_NAME_MAX}
// //                                             placeholder="Add name"
// //                                             onChange={(event) => update('name', event.target.value)}
// //                                         />
// //                                         {errors.name && <p className="admin-rule-form__error">{errors.name}</p>}
// //                                     </div>

// //                                     <div className="form-group form-row admin-rule-form__field">
// //                                         <label className="control-label" htmlFor="rule-text">Rule</label>
// //                                         <textarea
// //                                             id="rule-text"
// //                                             ref={ruleInputRef}
// //                                             rows={1}
// //                                             className={`form-control admin-ai-rule-prompt admin-rule-form__rule${errors.rule ? ' is-invalid' : ''}`}
// //                                             maxLength={RULE_TEXT_MAX}
// //                                             placeholder="Add rule"
// //                                             value={form.rule}
// //                                             onChange={(event) => update('rule', event.target.value.slice(0, RULE_TEXT_MAX))}
// //                                             onBlur={handleRuleBlur}
// //                                         />
// //                                         {showRuleCount && (
// //                                             <span className="admin-rule-form__count">{form.rule.length}/{RULE_TEXT_MAX}</span>
// //                                         )}
// //                                         {errors.rule && <p className="admin-rule-form__error">{errors.rule}</p>}
// //                                     </div>

// //                                     {showIntent && (
// //                                         <div className={`admin-rule-intent-box${intentError ? ' is-error' : ''}${intentExpanded ? ' is-expanded' : ''}`}>
// //                                             <svg className="admin-rule-intent-box__icon" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
// //                                                 <path d="M8 3.5 9.3 7.2a2 2 0 0 0 1.2 1.2L14.2 9.7l-3.7 1.3a2 2 0 0 0-1.2 1.2L8 15.9l-1.3-3.7a2 2 0 0 0-1.2-1.2L1.8 9.7l3.7-1.3a2 2 0 0 0 1.2-1.2L8 3.5Z" fill="#0097EF" />
// //                                                 <path d="M15 1.5l.6 1.6a1 1 0 0 0 .6.6l1.6.6-1.6.6a1 1 0 0 0-.6.6l-.6 1.6-.6-1.6a1 1 0 0 0-.6-.6l-1.6-.6 1.6-.6a1 1 0 0 0 .6-.6l.6-1.6Z" fill="#0097EF" />
// //                                                 <path d="M15.5 13.5l.4 1a.8.8 0 0 0 .5.5l1 .4-1 .4a.8.8 0 0 0-.5.5l-.4 1-.4-1a.8.8 0 0 0-.5-.5l-1-.4 1-.4a.8.8 0 0 0 .5-.5l.4-1Z" fill="#0097EF" />
// //                                             </svg>
// //                                             <div className="admin-rule-intent-box__content">
// //                                                 <span className="admin-rule-intent-box__label">Detected intent</span>
// //                                                 <p className="admin-rule-intent-box__text">
// //                                                     {intentLoading ? 'Reading the rule…' : intentError || intent}
// //                                                 </p>
// //                                                 {!intentLoading && (intentError || (intent && ruleChanged)) && (
// //                                                     <p className="admin-rule-intent-box__hint">
// //                                                         {intentError ? '' : 'The rule changed. '}
// //                                                         <button type="button" className="admin-rule-link-btn" onClick={detectIntent}>
// //                                                             {intentError ? 'Try again' : 'Detect again'}
// //                                                         </button>
// //                                                     </p>
// //                                                 )}
// //                                             </div>
// //                                             {!intentLoading && !intentError && (
// //                                                 <button
// //                                                     type="button"
// //                                                     className="admin-rule-intent-box__toggle"
// //                                                     onClick={() => setIntentExpanded((open) => !open)}
// //                                                     aria-expanded={intentExpanded}
// //                                                     aria-label={intentExpanded ? 'Show less' : 'Show more'}
// //                                                 >
// //                                                     <img src={chevronDownIcon} alt="" />
// //                                                 </button>
// //                                             )}
// //                                         </div>
// //                                     )}

// //                                     <div className="admin-rule-form__options">
// //                                         <div className="admin-rule-form__check">
// //                                             <div className="blue checkbox-custom table-check">
// //                                                 <input
// //                                                     type="checkbox"
// //                                                     id="rule-default"
// //                                                     className="list-child"
// //                                                     checked={form.isDefault}
// //                                                     onChange={(event) => update('isDefault', event.target.checked)}
// //                                                 />
// //                                                 <label htmlFor="rule-default" className="label-text" />
// //                                             </div>
// //                                             <label htmlFor="rule-default" className="admin-rule-form__check-label">
// //                                                 Default Rule <span className="admin-rule-form__check-hint">(Apply this rule to all members.)</span>
// //                                             </label>
// //                                         </div>
// //                                         {/* {isEdit && (
// //                                             <div className="admin-rule-form__check">
// //                                                 <div className="blue checkbox-custom table-check">
// //                                                     <input
// //                                                         type="checkbox"
// //                                                         id="rule-active"
// //                                                         className="list-child"
// //                                                         checked={form.isActive}
// //                                                         onChange={(event) => update('isActive', event.target.checked)}
// //                                                     />
// //                                                     <label htmlFor="rule-active" className="label-text" />
// //                                                 </div>
// //                                                 <label htmlFor="rule-active" className="admin-rule-form__check-label">Active</label>
// //                                             </div>
// //                                         )} */}
// //                                     </div>

// //                                     {form.isDefault ? (
// //                                         <p className="admin-rule-form__applies-all">Applies to every member</p>
// //                                     ) : (
// //                                         <div className="form-group form-row admin-rule-form__field">
// //                                             <label className="control-label" htmlFor="rule-members">Members</label>
// //                                             <RuleSearchSelect
// //                                                 inputId="rule-members"
// //                                                 placeholder="Add members"
// //                                                 selected={form.members}
// //                                                 options={memberOptions}
// //                                                 query={memberQuery}
// //                                                 loading={memberLoading}
// //                                                 emptyText="No users or groups found"
// //                                                 onQueryChange={setMemberQuery}
// //                                                 onSelect={(option) => update('members', [...form.members, option])}
// //                                                 onRemove={removeMember}
// //                                                 hideSelected
// //                                                 leadingIcon={memberIcon}
// //                                             />
// //                                             {form.members.length > 0 && (
// //                                                 <ul className="admin-rule-member-list">
// //                                                     {form.members.map((member) => (
// //                                                         <li key={member.id} className="admin-rule-member-list__item">
// //                                                             <span className="admin-rule-member-list__name">{member.label}</span>
// //                                                             {member.detail && member.detail !== member.label && (
// //                                                                 <>
// //                                                                     <span className="admin-rule-member-list__dot" aria-hidden="true" />
// //                                                                     <span className="admin-rule-member-list__detail">{member.detail}</span>
// //                                                                 </>
// //                                                             )}
// //                                                             <button
// //                                                                 type="button"
// //                                                                 className="admin-rule-member-list__remove"
// //                                                                 onClick={() => removeMember(member.id)}
// //                                                                 aria-label={`Remove ${member.label}`}
// //                                                             >
// //                                                                 <img src={closeIcon} alt="" />
// //                                                             </button>
// //                                                         </li>
// //                                                     ))}
// //                                                 </ul>
// //                                             )}
// //                                             {errors.members && <p className="admin-rule-form__error">{errors.members}</p>}
// //                                         </div>
// //                                     )}

// //                                     <div className="form-group form-row admin-rule-form__field">
// //                                         <label className="control-label" htmlFor="rule-note">Note</label>
// //                                         <div className="admin-rule-form__note">
// //                                             <img src={noteIcon} alt="" className="admin-rule-form__note-icon" />
// //                                             <textarea
// //                                                 id="rule-note"
// //                                                 className={`form-control admin-ai-rule-prompt admin-rule-form__note-input${errors.note ? ' is-invalid' : ''}`}
// //                                                 rows={3}
// //                                                 maxLength={RULE_NOTE_MAX}
// //                                                 placeholder="Add a note"
// //                                                 value={form.note}
// //                                                 onChange={(event) => update('note', event.target.value.slice(0, RULE_NOTE_MAX))}
// //                                             />
// //                                         </div>
// //                                         {errors.note && <p className="admin-rule-form__error">{errors.note}</p>}
// //                                     </div>

// //                                     {historyOpen && ruleId && <RuleHistoryPanel ruleId={ruleId} />}

// //                                     <div className="admin-rule-form__footer">
// //                                         <button type="button" className="btn-new" onClick={onClose} disabled={saving}>Cancel</button>
// //                                         <div className="admin-rule-form__footer-end">
// //                                             <button
// //                                                 type="button"
// //                                                 className={`btn-new${historyOpen ? ' active' : ''}`}
// //                                                 onClick={() => setHistoryOpen((open) => !open)}
// //                                                 disabled={saving || !isEdit}
// //                                                 aria-expanded={historyOpen}
// //                                                 title={isEdit ? (historyOpen ? 'Hide history' : 'Show this rule\'s history') : 'History is available after the rule is saved'}
// //                                             >
// //                                                 {historyOpen ? 'Hide history' : 'History'}
// //                                             </button>
// //                                             <button type="button" className="btn-new btn-new-bg" onClick={() => save()} disabled={saving}>
// //                                                 {saving ? 'Saving…' : 'Save'}
// //                                             </button>
// //                                         </div>
// //                                     </div>
// //                                 </>
// //                             )}
// //                         </div>
// //                     </div>
// //                 </div>
// //             </div>
// //             {replaceDefaultName !== null && (
// //                 <BaseModal
// //                     isOpen
// //                     onClose={() => setReplaceDefaultName(null)}
// //                     zIndex={1080}
// //                     closeOnBackdrop
// //                     closeOnEsc
// //                     showBackdrop
// //                     width="min(100vw, 420px)"
// //                     maxWidth="95vw"
// //                 >
// //                     <div className="admin-group-rule-modal admin-rule-confirm">
// //                         <div className="modal-dialog modal-dialog-centered">
// //                             <div className="modal-content">
// //                                 <div className="modal-header">
// //                                     <h5 className="modal-title modal-title-center">Replace default rule?</h5>
// //                                 </div>
// //                                 <div className="modal-body admin-rule-confirm__body">
// //                                     <p className="admin-rule-confirm__text">
// //                                         "{replaceDefaultName}" is the current default rule. Make this rule the default instead?
// //                                     </p>
// //                                     <div className="admin-rule-form__footer">
// //                                         <button type="button" className="btn-new" onClick={() => setReplaceDefaultName(null)}>
// //                                             Cancel
// //                                         </button>
// //                                         <button
// //                                             type="button"
// //                                             className="btn-new btn-new-bg"
// //                                             onClick={() => {
// //                                                 setReplaceDefaultName(null);
// //                                                 save(true);
// //                                             }}
// //                                         >
// //                                             Replace
// //                                         </button>
// //                                     </div>
// //                                 </div>
// //                             </div>
// //                         </div>
// //                     </div>
// //                 </BaseModal>
// //             )}
// //         </BaseModal>
// //     );
// // };

// // export default RuleFormModal;



// import BaseModal from '@components/ui/BaseModal';
// import InteractiveIcon from '@components/ui/InteractiveIcon';
// import { showError, showSuccess } from '@components/ui/toast/toastNotification';
// import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
// import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
// import closeIcon from '@images/close-icon.svg';
// import closeIconHover from '@images/close-icon-hover.svg';
// import chevronDownIcon from '@images/chevron-down-icon.svg';
// import noteIcon from '@images/menu-icon.svg';
// import memberIcon from '@images/profile-icon.svg';
// import RuleHistoryPanel from './RuleHistoryPanel';
// import RuleSearchSelect, { type RuleSearchOption } from '@features/AdminAiRuleMail/RuleSearchSelect';
// import { adminGetGroups, adminSearchAiGroupExcludeUsers } from '@services/adminService/adminService';
// import {
//     adminCreateRule,
//     adminDetectRuleIntent,
//     adminGetRule,
//     adminGetRules,
//     adminUpdateRule,
//     type RuleWritePayload,
// } from '@services/adminService/adminRuleService';
// import { useEffect, useLayoutEffect, useRef, useState } from 'react';
// import {
//     apiErrorMessage,
//     isSuccess,
//     readDetectedIntent,
//     readId,
//     readRule,
//     readRuleList,
//     RULE_NAME_MAX,
//     RULE_NOTE_MAX,
//     RULE_TEXT_MAX,
//     type AdminRule,
// } from './ruleModel';

// interface RuleFormModalProps {
//     /** Rule id to edit; null to create. */
//     ruleId: string | null;
//     onClose: () => void;
//     onSaved: () => void;
// }

// const SEARCH_DELAY_MS = 300;
// const USER_PREFIX = 'user:';
// const GROUP_PREFIX = 'group:';

// type FieldErrors = Partial<Record<'name' | 'rule' | 'note' | 'members', string>>;

// interface FormState {
//     name: string;
//     rule: string;
//     isDefault: boolean;
//     isActive: boolean;
//     note: string;
//     members: RuleSearchOption[];
// }

// const EMPTY_FORM: FormState = {
//     name: '',
//     rule: '',
//     isDefault: false,
//     isActive: true,
//     note: '',
//     members: [],
// };

// const userIdsOf = (members: RuleSearchOption[]) =>
//     members.filter((m) => m.id.startsWith(USER_PREFIX)).map((m) => m.id.slice(USER_PREFIX.length));
// const groupIdsOf = (members: RuleSearchOption[]) =>
//     members.filter((m) => m.id.startsWith(GROUP_PREFIX)).map((m) => m.id.slice(GROUP_PREFIX.length));

// const sameIds = (a: string[], b: string[]) => {
//     if (a.length !== b.length) return false;
//     const set = new Set(a);
//     return b.every((id) => set.has(id));
// };

// const formFromRule = (rule: AdminRule): FormState => ({
//     name: rule.name,
//     rule: rule.rule,
//     isDefault: rule.isDefault,
//     isActive: rule.isActive,
//     note: rule.note,
//     members: [
//         ...rule.members.users.map((user) => ({
//             id: `${USER_PREFIX}${user.id}`,
//             label: user.name,
//             detail: user.email || undefined,
//         })),
//         ...rule.members.groups.map((group) => ({
//             id: `${GROUP_PREFIX}${group.id}`,
//             label: group.name,
//             detail: `Group · ${group.memberCount} member${group.memberCount === 1 ? '' : 's'}`,
//         })),
//     ],
// });

// const RuleFormModal = ({ ruleId, onClose, onSaved }: RuleFormModalProps) => {
//     const isEdit = !!ruleId;
//     const [form, setForm] = useState<FormState>(EMPTY_FORM);
//     const [initial, setInitial] = useState<FormState | null>(null);
//     const [loading, setLoading] = useState(isEdit);
//     const [saving, setSaving] = useState(false);
//     const [errors, setErrors] = useState<FieldErrors>({});
//     /** Set while asking whether to replace the current default rule. */
//     const [replaceDefaultName, setReplaceDefaultName] = useState<string | null>(null);
//     const [historyOpen, setHistoryOpen] = useState(false);

//     const [intent, setIntent] = useState('');
//     const [intentLoading, setIntentLoading] = useState(false);
//     const [intentError, setIntentError] = useState('');
//     const lastDetectedRuleRef = useRef('');
//     const intentRequestRef = useRef(0);

//     const [intentExpanded, setIntentExpanded] = useState(false);
//     const ruleInputRef = useRef<HTMLTextAreaElement | null>(null);
//     /** True when the detected intent is longer than two lines. */
//     const [intentClipped, setIntentClipped] = useState(false);
//     const intentTextRef = useRef<HTMLParagraphElement | null>(null);

//     const [memberQuery, setMemberQuery] = useState('');
//     const [memberOptions, setMemberOptions] = useState<RuleSearchOption[]>([]);
//     const [memberLoading, setMemberLoading] = useState(false);

//     const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
//         setForm((current) => ({ ...current, [key]: value }));
//         if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
//     };

//     useEffect(() => {
//         if (!ruleId) return;
//         let cancelled = false;
//         const load = async () => {
//             setLoading(true);
//             const response = await adminGetRule(ruleId);
//             if (cancelled) return;
//             const rule = isSuccess(response) ? readRule(response) : null;
//             if (!rule) {
//                 showError(apiErrorMessage(response, 'The rule could not be loaded.'));
//                 onClose();
//                 return;
//             }
//             const next = formFromRule(rule);
//             setForm(next);
//             setInitial(next);
//             setIntent(rule.intentStatus === 'ready' ? rule.detectedIntent : '');
//             lastDetectedRuleRef.current = rule.intentStatus === 'ready' ? rule.rule : '';
//             setLoading(false);
//         };
//         load();
//         return () => {
//             cancelled = true;
//         };
//         // onClose is stable enough for a one-time load; re-running would refetch.
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [ruleId]);

//     // Users and groups for the member picker, searched together.
//     useEffect(() => {
//         if (form.isDefault) return;
//         let cancelled = false;
//         const handle = setTimeout(async () => {
//             setMemberLoading(true);
//             const search = memberQuery.trim() || undefined;
//             const [usersResponse, groupsResponse] = await Promise.all([
//                 adminSearchAiGroupExcludeUsers({ search, limit: 20 }),
//                 adminGetGroups({ search, page: 1, limit: 20 }),
//             ]);
//             if (cancelled) return;
//             const users = isSuccess(usersResponse) && Array.isArray(usersResponse?.data?.users)
//                 ? usersResponse.data.users
//                 : [];
//             const groupsData = groupsResponse?.data;
//             const groups = isSuccess(groupsResponse)
//                 ? (Array.isArray(groupsData?.groups) ? groupsData.groups : Array.isArray(groupsData) ? groupsData : [])
//                 : [];
//             const options: RuleSearchOption[] = [
//                 ...users
//                     .map((raw: any): RuleSearchOption | null => {
//                         const id = readId(raw) || (typeof raw?.userId === 'string' ? raw.userId : '');
//                         if (!id) return null;
//                         const name = typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : '';
//                         const email = typeof raw?.email === 'string' ? raw.email.trim() : '';
//                         return { id: `${USER_PREFIX}${id}`, label: name || email || 'User', detail: email || undefined };
//                     })
//                     .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
//                 ...groups
//                     .map((raw: any): RuleSearchOption | null => {
//                         const id = readId(raw);
//                         if (!id) return null;
//                         const count = Number(raw?.memberCount ?? raw?.membersCount ?? raw?.members?.length ?? 0) || 0;
//                         return {
//                             id: `${GROUP_PREFIX}${id}`,
//                             label: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Group',
//                             detail: `Group · ${count} member${count === 1 ? '' : 's'}`,
//                         };
//                     })
//                     .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
//             ];
//             setMemberOptions(options);
//             setMemberLoading(false);
//         }, SEARCH_DELAY_MS);
//         return () => {
//             cancelled = true;
//             clearTimeout(handle);
//         };
//     }, [memberQuery, form.isDefault]);

//     const detectIntent = async () => {
//         const text = form.rule.trim();
//         if (!text) {
//             setErrors((current) => ({ ...current, rule: 'Enter a rule first.' }));
//             return;
//         }
//         const requestId = ++intentRequestRef.current;
//         setIntentLoading(true);
//         setIntentError('');
//         const response = await adminDetectRuleIntent(text);
//         if (requestId !== intentRequestRef.current) return;
//         setIntentLoading(false);
//         const detected = isSuccess(response) ? readDetectedIntent(response) : '';
//         if (!detected) {
//             setIntent('');
//             setIntentError(apiErrorMessage(response, "Couldn't detect the intent. Try again."));
//             return;
//         }
//         lastDetectedRuleRef.current = text;
//         setIntent(detected);
//     };

//     const handleRuleBlur = () => {
//         const text = form.rule.trim();
//         if (!text || text === lastDetectedRuleRef.current || intentLoading) return;
//         detectIntent();
//     };

//     const validate = (): FieldErrors => {
//         const next: FieldErrors = {};
//         const name = form.name.trim();
//         const rule = form.rule.trim();
//         if (!name) next.name = 'Enter a rule name.';
//         else if (name.length > RULE_NAME_MAX) next.name = `Use ${RULE_NAME_MAX} characters or fewer.`;
//         if (!rule) next.rule = 'Enter the rule.';
//         else if (rule.length > RULE_TEXT_MAX) next.rule = `Use ${RULE_TEXT_MAX} characters or fewer.`;
//         if (form.note.trim().length > RULE_NOTE_MAX) next.note = `Use ${RULE_NOTE_MAX} characters or fewer.`;
//         if (!form.isDefault && form.members.length === 0) next.members = 'Add at least one member or group.';
//         return next;
//     };

//     const buildPayload = (): RuleWritePayload => {
//         const full: RuleWritePayload = {
//             name: form.name.trim(),
//             rule: form.rule.trim(),
//             isDefault: form.isDefault,
//             memberIds: form.isDefault ? [] : userIdsOf(form.members),
//             groupIds: form.isDefault ? [] : groupIdsOf(form.members),
//             note: form.note.trim(),
//         };
//         if (!isEdit || !initial) return full;

//         // Edit: send only the fields that changed.
//         const changed: RuleWritePayload = {};
//         if (full.name !== initial.name.trim()) changed.name = full.name;
//         if (full.rule !== initial.rule.trim()) changed.rule = full.rule;
//         if (full.isDefault !== initial.isDefault) changed.isDefault = full.isDefault;
//         if (full.note !== initial.note.trim()) changed.note = full.note;
//         if (form.isActive !== initial.isActive) changed.isActive = form.isActive;
//         const initialUsers = initial.isDefault ? [] : userIdsOf(initial.members);
//         const initialGroups = initial.isDefault ? [] : groupIdsOf(initial.members);
//         if (!sameIds(full.memberIds ?? [], initialUsers)) changed.memberIds = full.memberIds;
//         if (!sameIds(full.groupIds ?? [], initialGroups)) changed.groupIds = full.groupIds;
//         return changed;
//     };

//     /** Name of another rule that is currently the default, or null. */
//     const findOtherDefault = async (): Promise<string | null> => {
//         const response = await adminGetRules({ isDefault: true, limit: 1 });
//         // If the check fails, save anyway: the server still swaps the default safely
//         // and the success toast names the rule it replaced.
//         if (!isSuccess(response)) return null;
//         const current = readRuleList(response).rules.find((rule) => rule.id !== ruleId);
//         return current ? (current.name || 'Another rule') : null;
//     };

//     const save = async (confirmedReplace = false) => {
//         const nextErrors = validate();
//         setErrors(nextErrors);
//         if (Object.values(nextErrors).some(Boolean)) return;

//         const payload = buildPayload();
//         if (isEdit && Object.keys(payload).length === 0) {
//             onClose();
//             return;
//         }

//         setSaving(true);
//         try {
//             const becomingDefault = form.isDefault && (!isEdit || !initial?.isDefault);
//             if (becomingDefault && !confirmedReplace) {
//                 const otherDefault = await findOtherDefault();
//                 if (otherDefault) {
//                     setReplaceDefaultName(otherDefault);
//                     return;
//                 }
//             }

//             const response = isEdit && ruleId
//                 ? await adminUpdateRule(ruleId, payload)
//                 : await adminCreateRule(payload);
//             if (!isSuccess(response)) {
//                 const message = apiErrorMessage(response, 'The rule could not be saved.');
//                 // 409 is either a duplicate name, or another admin made a rule the default at the same time.
//                 const isDefaultConflict = /default/i.test(message);
//                 if (Number(response?.statusCode) === 409 && !isDefaultConflict) {
//                     setErrors((current) => ({ ...current, name: message }));
//                 } else {
//                     showError(message);
//                 }
//                 return;
//             }
//             const data = response?.data ?? {};
//             const replaced = data.replacedDefault && typeof data.replacedDefault === 'object' ? data.replacedDefault : null;
//             const serverToast = typeof data.message === 'string' && data.message.trim() ? data.message.trim() : '';
//             const baseToast = isEdit ? 'Rule updated' : 'Rule created';
//             showSuccess(
//                 serverToast
//                 || (replaced?.name ? `${baseToast}. It replaces "${replaced.name}" as the default rule.` : baseToast),
//             );
//             onSaved();
//             onClose();
//         } finally {
//             setSaving(false);
//         }
//     };

//     const ruleChanged = form.rule.trim() !== lastDetectedRuleRef.current;
//     const showIntent = intentLoading || !!intent || !!intentError;
//     const showRuleCount = form.rule.length > RULE_TEXT_MAX * 0.8;

//     // The rule box starts as one line and grows with its text.
//     useLayoutEffect(() => {
//         const el = ruleInputRef.current;
//         if (!el) return;
//         el.style.height = 'auto';
//         el.style.height = `${el.scrollHeight}px`;
//     }, [form.rule, loading]);

//     // The expand chevron is shown only when the text does not fit.
//     useLayoutEffect(() => {
//         const el = intentTextRef.current;
//         if (!el || intentExpanded) return;
//         setIntentClipped(el.scrollHeight > el.clientHeight + 1);
//     }, [intent, intentLoading, intentExpanded, loading]);

//     const removeMember = (id: string) => update('members', form.members.filter((m) => m.id !== id));

//     return (
//         <BaseModal
//             isOpen
//             onClose={saving ? () => undefined : onClose}
//             zIndex={1070}
//             closeOnBackdrop={!saving}
//             closeOnEsc={!saving}
//             draggable
//             showBackdrop
//             dragHandleSelector=".drag-handle"
//             width="min(100vw, 640px)"
//             maxWidth="95vw"
//         >
//             <div className="admin-group-rule-modal admin-rule-form-modal">
//                 <div className="modal-dialog modal-dialog-centered">
//                     <div className="modal-content">
//                         <div className="modal-header drag-handle">
//                             <button type="button" className="expand-btn btn hover-link icon-hover-effect drag-handle-btn">
//                                 <InteractiveIcon
//                                     defaultIcon={arrowPointingOutIcon}
//                                     hoverIcon={arrowPointingOutIconHover}
//                                     activeIcon=""
//                                     isActive={false}
//                                     alt=""
//                                     className="interactive-icon hover-image"
//                                     renderAs="img"
//                                     tooltip="Move"
//                                 />
//                             </button>
//                             <h5 className="modal-title modal-title-center">{isEdit ? 'Edit Rule' : 'Add Rule'}</h5>
//                             <button type="button" className="btn-close hover-link btn icon-hover-effect" onClick={onClose} disabled={saving} aria-label="Close">
//                                 <InteractiveIcon
//                                     defaultIcon={closeIcon}
//                                     hoverIcon={closeIconHover}
//                                     activeIcon=""
//                                     isActive={false}
//                                     alt=""
//                                     className="interactive-icon hover-image"
//                                     renderAs="img"
//                                     tooltip="Close"
//                                 />
//                             </button>
//                         </div>
//                         <div className="modal-body admin-rule-form">
//                             {loading ? (
//                                 <p className="admin-rule-form-status">Loading rule…</p>
//                             ) : (
//                                 <>
//                                     <div className="form-group form-row admin-rule-form-field">
//                                         <label className="control-label" htmlFor="rule-name">Rule Name</label>
//                                         <input
//                                             id="rule-name"
//                                             className={`form-control${errors.name ? ' is-invalid' : ''}`}
//                                             value={form.name}
//                                             maxLength={RULE_NAME_MAX}
//                                             placeholder="Add name"
//                                             onChange={(event) => update('name', event.target.value)}
//                                         />
//                                         {errors.name && <p className="invalid-feedback d-block">{errors.name}</p>}
//                                     </div>

//                                     <div className="form-group form-row admin-rule-form-field">
//                                         <label className="control-label" htmlFor="rule-text">Rule</label>
//                                         <textarea
//                                             id="rule-text"
//                                             ref={ruleInputRef}
//                                             rows={1}
//                                             className={`form-control admin-ai-rule-prompt admin-rule-form-rule${errors.rule ? ' is-invalid' : ''}`}
//                                             maxLength={RULE_TEXT_MAX}
//                                             placeholder="Add rule"
//                                             value={form.rule}
//                                             onChange={(event) => update('rule', event.target.value.slice(0, RULE_TEXT_MAX))}
//                                             onBlur={handleRuleBlur}
//                                         />
//                                         {showRuleCount && (
//                                             <span className="admin-rule-form-count">{form.rule.length}/{RULE_TEXT_MAX}</span>
//                                         )}
//                                         {errors.rule && <p className="invalid-feedback d-block">{errors.rule}</p>}
//                                     </div>

//                                     {showIntent && (
//                                         <div className={`admin-rule-intent-box${intentError ? ' is-error' : ''}${intentExpanded ? ' is-expanded' : ''}${intentLoading ? ' is-loading' : ''}${intentClipped ? ' is-clipped' : ''}`} aria-busy={intentLoading}>
//                                             <svg className="admin-rule-intent-box-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
//                                                 <path d="M8 3.5 9.3 7.2a2 2 0 0 0 1.2 1.2L14.2 9.7l-3.7 1.3a2 2 0 0 0-1.2 1.2L8 15.9l-1.3-3.7a2 2 0 0 0-1.2-1.2L1.8 9.7l3.7-1.3a2 2 0 0 0 1.2-1.2L8 3.5Z" fill="#0097EF" />
//                                                 <path d="M15 1.5l.6 1.6a1 1 0 0 0 .6.6l1.6.6-1.6.6a1 1 0 0 0-.6.6l-.6 1.6-.6-1.6a1 1 0 0 0-.6-.6l-1.6-.6 1.6-.6a1 1 0 0 0 .6-.6l.6-1.6Z" fill="#0097EF" />
//                                                 <path d="M15.5 13.5l.4 1a.8.8 0 0 0 .5.5l1 .4-1 .4a.8.8 0 0 0-.5.5l-.4 1-.4-1a.8.8 0 0 0-.5-.5l-1-.4 1-.4a.8.8 0 0 0 .5-.5l.4-1Z" fill="#0097EF" />
//                                             </svg>
//                                             <div className="admin-rule-intent-box-content">
//                                                 <span className="admin-rule-intent-box-label">Detected intent</span>
//                                                 {intentLoading ? (
//                                                     <div className="admin-rule-intent-box-loader" role="status" aria-label="Reading the rule">
//                                                         <span />
//                                                         <span />
//                                                     </div>
//                                                 ) : (
//                                                     <p ref={intentTextRef} className="admin-rule-intent-box-text">
//                                                         {intentError || intent}
//                                                     </p>
//                                                 )}
//                                                 {!intentLoading && (intentError || (intent && ruleChanged)) && (
//                                                     <p className="admin-rule-intent-box-hint">
//                                                         {intentError ? '' : 'The rule changed. '}
//                                                         <button type="button" className="admin-rule-link-btn" onClick={detectIntent}>
//                                                             {intentError ? 'Try again' : 'Detect again'}
//                                                         </button>
//                                                     </p>
//                                                 )}
//                                             </div>
//                                             {!intentLoading && !intentError && (intentClipped || intentExpanded) && (
//                                                 <button
//                                                     type="button"
//                                                     className="admin-rule-intent-box-toggle"
//                                                     onClick={() => setIntentExpanded((open) => !open)}
//                                                     aria-expanded={intentExpanded}
//                                                     aria-label={intentExpanded ? 'Show less' : 'Show more'}
//                                                 >
//                                                     <img src={chevronDownIcon} alt="" />
//                                                 </button>
//                                             )}
//                                         </div>
//                                     )}

//                                     <div className="admin-rule-form-options">
//                                         <div className="admin-rule-form-check">
//                                             <div className="blue checkbox-custom table-check">
//                                                 <input
//                                                     type="checkbox"
//                                                     id="rule-default"
//                                                     className="list-child"
//                                                     checked={form.isDefault}
//                                                     onChange={(event) => update('isDefault', event.target.checked)}
//                                                 />
//                                                 <label htmlFor="rule-default" className="label-text" />
//                                             </div>
//                                             <label htmlFor="rule-default" className="admin-rule-form-check-label">
//                                                 Default Rule <span className="admin-rule-form-check-hint">(Apply this rule to all members.)</span>
//                                             </label>
//                                         </div>
//                                         {/* {isEdit && (
//                                             <div className="admin-rule-form-check">
//                                                 <div className="blue checkbox-custom table-check">
//                                                     <input
//                                                         type="checkbox"
//                                                         id="rule-active"
//                                                         className="list-child"
//                                                         checked={form.isActive}
//                                                         onChange={(event) => update('isActive', event.target.checked)}
//                                                     />
//                                                     <label htmlFor="rule-active" className="label-text" />
//                                                 </div>
//                                                 <label htmlFor="rule-active" className="admin-rule-form-check-label">Active</label>
//                                             </div>
//                                         )} */}
//                                     </div>

//                                     {!form.isDefault && (
//                                         <div className="form-group form-row admin-rule-form-field">
//                                             <label className="control-label" htmlFor="rule-members">Members</label>
//                                             <RuleSearchSelect
//                                                 inputId="rule-members"
//                                                 placeholder="Add members"
//                                                 selected={form.members}
//                                                 options={memberOptions}
//                                                 query={memberQuery}
//                                                 loading={memberLoading}
//                                                 emptyText="No users or groups found"
//                                                 onQueryChange={setMemberQuery}
//                                                 onSelect={(option) => update('members', [...form.members, option])}
//                                                 onRemove={removeMember}
//                                                 hideSelected
//                                                 leadingIcon={memberIcon}
//                                             />
//                                             {form.members.length > 0 && (
//                                                 <ul className="admin-rule-member-list">
//                                                     {form.members.map((member) => (
//                                                         <li key={member.id} className="admin-rule-member-list-item">
//                                                             <span className="admin-rule-member-list-name">{member.label}</span>
//                                                             {member.detail && member.detail !== member.label && (
//                                                                 <>
//                                                                     <span className="admin-rule-member-list-dot" aria-hidden="true" />
//                                                                     <span className="admin-rule-member-list-detail">{member.detail}</span>
//                                                                 </>
//                                                             )}
//                                                             <button
//                                                                 type="button"
//                                                                 className="admin-rule-member-list-remove"
//                                                                 onClick={() => removeMember(member.id)}
//                                                                 aria-label={`Remove ${member.label}`}
//                                                             >
//                                                                 <img src={closeIcon} alt="" />
//                                                             </button>
//                                                         </li>
//                                                     ))}
//                                                 </ul>
//                                             )}
//                                             {errors.members && <p className="invalid-feedback d-block">{errors.members}</p>}
//                                         </div>
//                                     )}

//                                     <div className="form-group form-row admin-rule-form-field">
//                                         <label className="control-label" htmlFor="rule-note">Note</label>
//                                         <div className="admin-rule-form-note">
//                                             <img src={noteIcon} alt="" className="admin-rule-form-note-icon" />
//                                             <textarea
//                                                 id="rule-note"
//                                                 className={`form-control admin-ai-rule-prompt admin-rule-form-note-input${errors.note ? ' is-invalid' : ''}`}
//                                                 rows={3}
//                                                 maxLength={RULE_NOTE_MAX}
//                                                 placeholder="Add a note"
//                                                 value={form.note}
//                                                 onChange={(event) => update('note', event.target.value.slice(0, RULE_NOTE_MAX))}
//                                             />
//                                         </div>
//                                         {errors.note && <p className="invalid-feedback d-block">{errors.note}</p>}
//                                     </div>

//                                     {historyOpen && ruleId && <RuleHistoryPanel ruleId={ruleId} />}

//                                     <div className="admin-rule-form-footer">
//                                         <button type="button" className="btn-new" onClick={onClose} disabled={saving}>Cancel</button>
//                                         <div className="admin-rule-form-footer-end">
//                                             <button
//                                                 type="button"
//                                                 className={`admin-rule-form-history${historyOpen ? ' active' : ''}`}
//                                                 onClick={() => setHistoryOpen((open) => !open)}
//                                                 disabled={saving || !isEdit}
//                                                 aria-expanded={historyOpen}
//                                                 title={isEdit ? (historyOpen ? 'Hide history' : 'Show this rule\'s history') : 'History is available after the rule is saved'}
//                                             >
//                                                 <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
//                                                     <path d="M2.5 8a5.5 5.5 0 1 0 1.7-4L2.5 5.5M2.5 2.5v3h3M8 5v3.2l2 1.3" />
//                                                 </svg>
//                                                 {historyOpen ? 'Hide history' : 'History'}
//                                             </button>
//                                             <button type="button" className="btn-new btn-new-bg" onClick={() => save()} disabled={saving}>
//                                                 {saving ? 'Saving…' : 'Save'}
//                                             </button>
//                                         </div>
//                                     </div>
//                                 </>
//                             )}
//                         </div>
//                     </div>
//                 </div>
//             </div>
//             {replaceDefaultName !== null && (
//                 <BaseModal
//                     isOpen
//                     onClose={() => setReplaceDefaultName(null)}
//                     zIndex={1080}
//                     closeOnBackdrop
//                     closeOnEsc
//                     showBackdrop
//                     width="min(100vw, 420px)"
//                     maxWidth="95vw"
//                 >
//                     <div className="admin-group-rule-modal admin-rule-confirm">
//                         <div className="modal-dialog modal-dialog-centered">
//                             <div className="modal-content">
//                                 <div className="modal-header">
//                                     <h5 className="modal-title modal-title-center">Change default rule?</h5>
//                                 </div>
//                                 <div className="modal-body admin-rule-confirm-body">
//                                     <p className="admin-rule-confirm-text">
//                                         A default rule already exists. Do you want to replace it with this rule?
//                                     </p>
//                                     <div className="admin-rule-form-footer">
//                                         <button type="button" className="btn-new" onClick={() => setReplaceDefaultName(null)}>
//                                             Cancel
//                                         </button>
//                                         <button
//                                             type="button"
//                                             className="btn-new btn-new-bg"
//                                             onClick={() => {
//                                                 setReplaceDefaultName(null);
//                                                 save(true);
//                                             }}
//                                         >
//                                             Replace rule
//                                         </button>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </BaseModal>
//             )}
//         </BaseModal>
//     );
// };

// export default RuleFormModal;


import BaseModal from '@components/ui/BaseModal';
import LoadingButton from '@components/ui/form/LoadingButton';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import { showError, showSuccess } from '@components/ui/toast/toastNotification';
import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
import closeIcon from '@images/close-icon.svg';
import closeIconHover from '@images/close-icon-hover.svg';
import chevronDownIcon from '@images/chevron-down-icon.svg';
import noteIcon from '@images/description-icon-16.svg';
import memberIcon from '@images/add-pesion-icon.svg';
import historyIcon from '@images/history-icon.svg';
import historyIconHover from '@images/history-icon-hover.svg';
import RuleHistoryPanel from './RuleHistoryPanel';
import Select2Wrapper from '@components/ui/form/Select2Wrapper';
import type { RuleSearchOption } from '@features/AdminAiRuleMail/RuleSearchSelect';
import SimpleBar from 'simplebar-react';
import { adminGetGroups, adminSearchAiGroupExcludeUsers } from '@services/adminService/adminService';
import {
    adminCreateRule,
    adminDetectRuleIntent,
    adminGetRule,
    adminGetRules,
    adminUpdateRule,
    type RuleWritePayload,
} from '@services/adminService/adminRuleService';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
    apiErrorMessage,
    isSuccess,
    readDetectedIntent,
    readId,
    readRule,
    readRuleList,
    RULE_NAME_MAX,
    RULE_NOTE_MAX,
    RULE_TEXT_MAX,
    type AdminRule,
} from './ruleModel';

interface RuleFormModalProps {
    /** Rule id to edit; null to create. */
    ruleId: string | null;
    onClose: () => void;
    onSaved: () => void;
}

const SEARCH_DELAY_MS = 300;
const USER_PREFIX = 'user:';
const GROUP_PREFIX = 'group:';

type FieldErrors = Partial<Record<'name' | 'rule' | 'note' | 'members', string>>;

interface FormState {
    name: string;
    rule: string;
    isDefault: boolean;
    isActive: boolean;
    note: string;
    members: RuleSearchOption[];
}

const EMPTY_FORM: FormState = {
    name: '',
    rule: '',
    isDefault: false,
    isActive: true,
    note: '',
    members: [],
};

const userIdsOf = (members: RuleSearchOption[]) =>
    members.filter((m) => m.id.startsWith(USER_PREFIX)).map((m) => m.id.slice(USER_PREFIX.length));
const groupIdsOf = (members: RuleSearchOption[]) =>
    members.filter((m) => m.id.startsWith(GROUP_PREFIX)).map((m) => m.id.slice(GROUP_PREFIX.length));

const sameIds = (a: string[], b: string[]) => {
    if (a.length !== b.length) return false;
    const set = new Set(a);
    return b.every((id) => set.has(id));
};

const formFromRule = (rule: AdminRule): FormState => ({
    name: rule.name,
    rule: rule.rule,
    isDefault: rule.isDefault,
    isActive: rule.isActive,
    note: rule.note,
    members: [
        ...rule.members.users.map((user) => ({
            id: `${USER_PREFIX}${user.id}`,
            label: user.name,
            detail: user.email || undefined,
        })),
        ...rule.members.groups.map((group) => ({
            id: `${GROUP_PREFIX}${group.id}`,
            label: group.name,
            detail: `Group · ${group.memberCount} member${group.memberCount === 1 ? '' : 's'}`,
        })),
    ],
});

const RuleFormModal = ({ ruleId, onClose, onSaved }: RuleFormModalProps) => {
    const isEdit = !!ruleId;
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [initial, setInitial] = useState<FormState | null>(null);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<FieldErrors>({});
    /** Set while asking whether to replace the current default rule. */
    const [replaceDefaultName, setReplaceDefaultName] = useState<string | null>(null);
    const [historyOpen, setHistoryOpen] = useState(false);

    const [intent, setIntent] = useState('');
    const [intentLoading, setIntentLoading] = useState(false);
    const [intentError, setIntentError] = useState('');
    const lastDetectedRuleRef = useRef('');
    const intentRequestRef = useRef(0);

    const [intentExpanded, setIntentExpanded] = useState(false);
    const ruleInputRef = useRef<HTMLTextAreaElement | null>(null);
    /** True when the detected intent is longer than two lines. */
    const [intentClipped, setIntentClipped] = useState(false);
    const intentTextRef = useRef<HTMLParagraphElement | null>(null);

    const [memberQuery, setMemberQuery] = useState('');
    const [memberOptions, setMemberOptions] = useState<RuleSearchOption[]>([]);
    const [memberLoading, setMemberLoading] = useState(false);

    const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((current) => ({ ...current, [key]: value }));
        if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
    };

    useEffect(() => {
        if (!ruleId) return;
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            const response = await adminGetRule(ruleId);
            if (cancelled) return;
            const rule = isSuccess(response) ? readRule(response) : null;
            if (!rule) {
                showError(apiErrorMessage(response, 'The rule could not be loaded.'));
                onClose();
                return;
            }
            const next = formFromRule(rule);
            setForm(next);
            setInitial(next);
            setIntent(rule.intentStatus === 'ready' ? rule.detectedIntent : '');
            lastDetectedRuleRef.current = rule.intentStatus === 'ready' ? rule.rule : '';
            setLoading(false);
        };
        load();
        return () => {
            cancelled = true;
        };
        // onClose is stable enough for a one-time load; re-running would refetch.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ruleId]);

    // Users and groups for the member picker, searched together.
    useEffect(() => {
        if (form.isDefault) return;
        let cancelled = false;
        const handle = setTimeout(async () => {
            setMemberLoading(true);
            const search = memberQuery.trim() || undefined;
            const [usersResponse, groupsResponse] = await Promise.all([
                adminSearchAiGroupExcludeUsers({ search, limit: 20 }),
                adminGetGroups({ search, page: 1, limit: 20 }),
            ]);
            if (cancelled) return;
            const users = isSuccess(usersResponse) && Array.isArray(usersResponse?.data?.users)
                ? usersResponse.data.users
                : [];
            const groupsData = groupsResponse?.data;
            const groups = isSuccess(groupsResponse)
                ? (Array.isArray(groupsData?.groups) ? groupsData.groups : Array.isArray(groupsData) ? groupsData : [])
                : [];
            const options: RuleSearchOption[] = [
                ...users
                    .map((raw: any): RuleSearchOption | null => {
                        const id = readId(raw) || (typeof raw?.userId === 'string' ? raw.userId : '');
                        if (!id) return null;
                        const name = typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : '';
                        const email = typeof raw?.email === 'string' ? raw.email.trim() : '';
                        return { id: `${USER_PREFIX}${id}`, label: name || email || 'User', detail: email || undefined };
                    })
                    .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
                ...groups
                    .map((raw: any): RuleSearchOption | null => {
                        const id = readId(raw);
                        if (!id) return null;
                        const count = Number(raw?.memberCount ?? raw?.membersCount ?? raw?.members?.length ?? 0) || 0;
                        return {
                            id: `${GROUP_PREFIX}${id}`,
                            label: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Group',
                            detail: `Group · ${count} member${count === 1 ? '' : 's'}`,
                        };
                    })
                    .filter((option: RuleSearchOption | null): option is RuleSearchOption => !!option),
            ];
            setMemberOptions(options);
            setMemberLoading(false);
        }, SEARCH_DELAY_MS);
        return () => {
            cancelled = true;
            clearTimeout(handle);
        };
    }, [memberQuery, form.isDefault]);

    const detectIntent = async () => {
        const text = form.rule.trim();
        if (!text) {
            setErrors((current) => ({ ...current, rule: 'Enter a rule first.' }));
            return;
        }
        const requestId = ++intentRequestRef.current;
        setIntentLoading(true);
        setIntentError('');
        const response = await adminDetectRuleIntent(text);
        if (requestId !== intentRequestRef.current) return;
        setIntentLoading(false);
        const detected = isSuccess(response) ? readDetectedIntent(response) : '';
        if (!detected) {
            setIntent('');
            setIntentError(apiErrorMessage(response, "Couldn't detect the intent. Try again."));
            return;
        }
        lastDetectedRuleRef.current = text;
        setIntent(detected);
    };

    const handleRuleBlur = () => {
        const text = form.rule.trim();
        if (!text || text === lastDetectedRuleRef.current || intentLoading) return;
        detectIntent();
    };

    const validate = (): FieldErrors => {
        const next: FieldErrors = {};
        const name = form.name.trim();
        const rule = form.rule.trim();
        if (!name) next.name = 'Enter a rule name.';
        else if (name.length > RULE_NAME_MAX) next.name = `Use ${RULE_NAME_MAX} characters or fewer.`;
        if (!rule) next.rule = 'Enter the rule.';
        else if (rule.length > RULE_TEXT_MAX) next.rule = `Use ${RULE_TEXT_MAX} characters or fewer.`;
        if (form.note.trim().length > RULE_NOTE_MAX) next.note = `Use ${RULE_NOTE_MAX} characters or fewer.`;
        if (!form.isDefault && form.members.length === 0) next.members = 'Add at least one member or group.';
        return next;
    };

    const buildPayload = (): RuleWritePayload => {
        const full: RuleWritePayload = {
            name: form.name.trim(),
            rule: form.rule.trim(),
            isDefault: form.isDefault,
            memberIds: form.isDefault ? [] : userIdsOf(form.members),
            groupIds: form.isDefault ? [] : groupIdsOf(form.members),
            note: form.note.trim(),
        };
        if (!isEdit || !initial) return full;

        // Edit: send only the fields that changed.
        const changed: RuleWritePayload = {};
        if (full.name !== initial.name.trim()) changed.name = full.name;
        if (full.rule !== initial.rule.trim()) changed.rule = full.rule;
        if (full.isDefault !== initial.isDefault) changed.isDefault = full.isDefault;
        if (full.note !== initial.note.trim()) changed.note = full.note;
        if (form.isActive !== initial.isActive) changed.isActive = form.isActive;
        const initialUsers = initial.isDefault ? [] : userIdsOf(initial.members);
        const initialGroups = initial.isDefault ? [] : groupIdsOf(initial.members);
        if (!sameIds(full.memberIds ?? [], initialUsers)) changed.memberIds = full.memberIds;
        if (!sameIds(full.groupIds ?? [], initialGroups)) changed.groupIds = full.groupIds;
        return changed;
    };

    /** Name of another rule that is currently the default, or null. */
    const findOtherDefault = async (): Promise<string | null> => {
        const response = await adminGetRules({ isDefault: true, limit: 1 });
        // If the check fails, save anyway: the server still swaps the default safely
        // and the success toast names the rule it replaced.
        if (!isSuccess(response)) return null;
        const current = readRuleList(response).rules.find((rule) => rule.id !== ruleId);
        return current ? (current.name || 'Another rule') : null;
    };

    const save = async (confirmedReplace = false) => {
        const nextErrors = validate();
        setErrors(nextErrors);
        if (Object.values(nextErrors).some(Boolean)) return;

        const payload = buildPayload();
        if (isEdit && Object.keys(payload).length === 0) {
            onClose();
            return;
        }

        setSaving(true);
        try {
            const becomingDefault = form.isDefault && (!isEdit || !initial?.isDefault);
            if (becomingDefault && !confirmedReplace) {
                const otherDefault = await findOtherDefault();
                if (otherDefault) {
                    setReplaceDefaultName(otherDefault);
                    return;
                }
            }

            const response = isEdit && ruleId
                ? await adminUpdateRule(ruleId, payload)
                : await adminCreateRule(payload);
            if (!isSuccess(response)) {
                const message = apiErrorMessage(response, 'The rule could not be saved.');
                // 409 is either a duplicate name, or another admin made a rule the default at the same time.
                const isDefaultConflict = /default/i.test(message);
                if (Number(response?.statusCode) === 409 && !isDefaultConflict) {
                    setErrors((current) => ({ ...current, name: message }));
                } else {
                    showError(message);
                }
                return;
            }
            const data = response?.data ?? {};
            const replaced = data.replacedDefault && typeof data.replacedDefault === 'object' ? data.replacedDefault : null;
            const serverToast = typeof data.message === 'string' && data.message.trim() ? data.message.trim() : '';
            const baseToast = isEdit ? 'Rule updated' : 'Rule created';
            showSuccess(
                serverToast
                || (replaced?.name ? `${baseToast}. It replaces "${replaced.name}" as the default rule.` : baseToast),
            );
            onSaved();
            onClose();
        } finally {
            setSaving(false);
        }
    };

    const ruleChanged = form.rule.trim() !== lastDetectedRuleRef.current;
    const showIntent = intentLoading || !!intent || !!intentError;
    const showRuleCount = form.rule.length > RULE_TEXT_MAX * 0.8;

    // The rule box starts as one line and grows with its text.
    useLayoutEffect(() => {
        const el = ruleInputRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    }, [form.rule, loading]);

    // The expand chevron is shown only when the text does not fit.
    useLayoutEffect(() => {
        const el = intentTextRef.current;
        if (!el || intentExpanded) return;
        setIntentClipped(el.scrollHeight > el.clientHeight + 1);
    }, [intent, intentLoading, intentExpanded, loading]);

    const removeMember = (id: string) => update('members', form.members.filter((m) => m.id !== id));

    // Selected members stay in the list so their names survive a new search.
    const knownMembers = new Map([...memberOptions, ...form.members].map((m) => [m.id, m]));
    const memberSelectOptions = Array.from(knownMembers.values()).map((m) => ({
        value: m.id,
        name: m.label,
        email: m.detail,
    }));
    const changeMembers = (ids: string[]) =>
        update('members', ids.map((id) => knownMembers.get(id)).filter((m): m is RuleSearchOption => !!m));

    // History opens below the note, so bring it into view while it loads.
    const historyRef = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        const el = historyRef.current;
        const scroller = el?.parentElement;
        if (!historyOpen || !el || !scroller) return;
        const observer = new ResizeObserver(() => scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' }));
        observer.observe(el);
        const stop = setTimeout(() => observer.disconnect(), 1500);
        return () => {
            clearTimeout(stop);
            observer.disconnect();
        };
    }, [historyOpen]);

    return (
        <BaseModal
            isOpen
            onClose={saving ? () => undefined : onClose}
            zIndex={1070}
            closeOnBackdrop={!saving}
            closeOnEsc={!saving}
            draggable
            showBackdrop
            dragHandleSelector=".drag-handle"
            width="min(100vw, 640px)"
            maxWidth="95vw"
        >
            <div className="admin-group-rule-modal admin-rule-form-modal">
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
                            <h5 className="modal-title modal-title-center">{isEdit ? 'Edit Rule' : 'Add Rule'}</h5>
                            <button type="button" className="btn-close hover-link btn icon-hover-effect" onClick={onClose} disabled={saving} aria-label="Close">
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
                        <div className="modal-body admin-rule-form">
                            {loading ? (
                                <p className="admin-rule-form-status">Loading rule…</p>
                            ) : (
                                <>
                                    <div className="form-group form-row admin-rule-form-field">
                                        <label className="control-label" htmlFor="rule-name">Rule Name</label>
                                        <input
                                            id="rule-name"
                                            className={`form-control${errors.name ? ' is-invalid' : ''}`}
                                            value={form.name}
                                            maxLength={RULE_NAME_MAX}
                                            placeholder="Add name"
                                            onChange={(event) => update('name', event.target.value)}
                                        />
                                        {errors.name && <p className="invalid-feedback d-block">{errors.name}</p>}
                                    </div>

                                    <div className="form-group form-row admin-rule-form-field">
                                        <label className="control-label" htmlFor="rule-text">Rule</label>
                                        <textarea
                                            id="rule-text"
                                            ref={ruleInputRef}
                                            rows={1}
                                            className={`form-control admin-rule-form-rule${errors.rule ? ' is-invalid' : ''}`}
                                            maxLength={RULE_TEXT_MAX}
                                            placeholder="Add rule"
                                            value={form.rule}
                                            onChange={(event) => update('rule', event.target.value.slice(0, RULE_TEXT_MAX))}
                                            onBlur={handleRuleBlur}
                                        />
                                        {showRuleCount && (
                                            <span className="admin-rule-form-count">{form.rule.length}/{RULE_TEXT_MAX}</span>
                                        )}
                                        {errors.rule && <p className="invalid-feedback d-block">{errors.rule}</p>}
                                    </div>

                                    {showIntent && (
                                        <div className={`admin-rule-intent-box${intentError ? ' is-error' : ''}${intentExpanded ? ' is-expanded' : ''}${intentLoading ? ' is-loading' : ''}${intentClipped ? ' is-clipped' : ''}`} aria-busy={intentLoading}>
                                           <svg className="admin-rule-intent-box-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <path d="M5.31332 14.1984L3.04821 13.305C2.31727 13.0167 2.31727 11.9823 3.0482 11.694L5.31332 10.8007C5.53648 10.7127 5.71312 10.536 5.80114 10.3128L6.69449 8.04768C6.98277 7.31676 8.01722 7.31676 8.30551 8.04768L9.19883 10.3128C9.28683 10.536 9.4635 10.7127 9.68667 10.8007L11.9518 11.694C12.6827 11.9823 12.6827 13.0167 11.9518 13.305L9.68667 14.1984C9.4635 14.2864 9.28683 14.463 9.19883 14.6862L8.30551 16.9513C8.01723 17.6822 6.98277 17.6822 6.69449 16.9513L5.80114 14.6862C5.71313 14.463 5.53648 14.2864 5.31332 14.1984Z" fill="#0073B6"/>
                                                <path d="M12.8147 6.92636L11.1231 6.2592C10.7363 6.1067 10.7363 5.5592 11.1231 5.4067L12.8147 4.73953C12.9328 4.69295 13.0263 4.59945 13.0729 4.48136L13.7401 2.7897C13.8926 2.40295 14.4401 2.40295 14.5926 2.7897L15.2597 4.48136C15.3063 4.59945 15.3998 4.69295 15.5179 4.73953L17.2096 5.4067C17.5963 5.5592 17.5963 6.1067 17.2096 6.2592L15.5179 6.92636C15.3998 6.97295 15.3063 7.06645 15.2597 7.18453L14.5926 8.8762C14.4401 9.26295 13.8926 9.26295 13.7401 8.8762L13.0729 7.18453C13.0263 7.06645 12.9328 6.97295 12.8147 6.92636Z" fill="#0073B6"/>
                                            </svg>

                                            <div className="admin-rule-intent-box-content">
                                                <span className="admin-rule-intent-box-label">Detected intent</span>
                                                {intentLoading ? (
                                                    <div className="admin-rule-intent-box-loader" role="status" aria-label="Reading the rule">
                                                        <span />
                                                        <span />
                                                    </div>
                                                ) : (
                                                    <p ref={intentTextRef} className="admin-rule-intent-box-text">
                                                        {intentError || intent}
                                                    </p>
                                                )}
                                                {!intentLoading && (intentError || (intent && ruleChanged)) && (
                                                    <p className="admin-rule-intent-box-hint">
                                                        {intentError ? '' : 'The rule changed. '}
                                                        <button type="button" className="admin-rule-link-btn" onClick={detectIntent}>
                                                            {intentError ? 'Try again' : 'Detect again'}
                                                        </button>
                                                    </p>
                                                )}
                                            </div>
                                            {!intentLoading && !intentError && (intentClipped || intentExpanded) && (
                                                <button
                                                    type="button"
                                                    className="admin-rule-intent-box-toggle"
                                                    onClick={() => setIntentExpanded((open) => !open)}
                                                    aria-expanded={intentExpanded}
                                                    aria-label={intentExpanded ? 'Show less' : 'Show more'}
                                                >
                                                    <img src={chevronDownIcon} alt="" />
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    <div className="admin-rule-form-options">
                                        <div className="admin-rule-form-check">
                                            <div className="blue checkbox-custom table-check">
                                                <input
                                                    type="checkbox"
                                                    id="rule-default"
                                                    className="list-child"
                                                    checked={form.isDefault}
                                                    onChange={(event) => update('isDefault', event.target.checked)}
                                                />
                                                <label htmlFor="rule-default" className="label-text" />
                                            </div>
                                            <label htmlFor="rule-default" className="admin-rule-form-check-label">
                                                Default Rule <span className="admin-rule-form-check-hint">(Apply this rule to all members.)</span>
                                            </label>
                                        </div>
                                        {/* {isEdit && (
                                            <div className="admin-rule-form-check">
                                                <div className="blue checkbox-custom table-check">
                                                    <input
                                                        type="checkbox"
                                                        id="rule-active"
                                                        className="list-child"
                                                        checked={form.isActive}
                                                        onChange={(event) => update('isActive', event.target.checked)}
                                                    />
                                                    <label htmlFor="rule-active" className="label-text" />
                                                </div>
                                                <label htmlFor="rule-active" className="admin-rule-form-check-label">Active</label>
                                            </div>
                                        )} */}
                                    </div>

                                    {!form.isDefault && (
                                        <div className="form-group form-row select2-profile admin-rule-form-field">
                                            <label className="control-label">Members</label>
                                            <div className="input-control">
                                                <div className="input-icon-add">
                                                    <img src={memberIcon} alt="" width={16} height={16} className="input-icon-1" />
                                                    <Select2Wrapper
                                                        value={form.members.map((m) => m.id)}
                                                        onChange={changeMembers}
                                                        options={memberSelectOptions}
                                                        onInputChange={setMemberQuery}
                                                        onClose={() => setMemberQuery('')}
                                                        isLoading={memberLoading}
                                                        placeholder="Add members"
                                                        isMulti={true}
                                                        isModal={true}
                                                        keepOptionValue
                                                        hideSelectedValues
                                                    />
                                                </div>
                                            </div>
                                            {form.members.length > 0 && (
                                                <SimpleBar className="admin-rule-member-scroll" autoHide={false}>
                                                    <ul className="admin-rule-member-list">
                                                        {form.members.map((member) => (
                                                            <li key={member.id} className="admin-rule-member-list-item">
                                                                <span className="admin-rule-member-list-name">
                                                                    {member.label}{member.detail && member.detail !== member.label ? ':' : ''}
                                                                </span>
                                                                {member.detail && member.detail !== member.label && (
                                                                    <span className="admin-rule-member-list-detail">{member.detail}</span>
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    className="admin-rule-member-list-remove"
                                                                    onClick={() => removeMember(member.id)}
                                                                    aria-label={`Remove ${member.label}`}
                                                                >
                                                                    <img src={closeIcon} alt="" />
                                                                </button>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </SimpleBar>
                                            )}
                                            {errors.members && <p className="invalid-feedback d-block">{errors.members}</p>}
                                        </div>
                                    )}

                                    <div className="form-group form-row admin-rule-form-field">
                                        <label className="control-label" htmlFor="rule-note">Note</label>
                                        <div className="admin-rule-form-note">
                                            <img src={noteIcon} alt="" className="admin-rule-form-note-icon" />
                                            <textarea
                                                id="rule-note"
                                                className={`form-control admin-ai-rule-prompt admin-rule-form-note-input${errors.note ? ' is-invalid' : ''}`}
                                                rows={3}
                                                maxLength={RULE_NOTE_MAX}
                                                placeholder="Add a note"
                                                value={form.note}
                                                onChange={(event) => update('note', event.target.value.slice(0, RULE_NOTE_MAX))}
                                            />
                                        </div>
                                        {errors.note && <p className="invalid-feedback d-block">{errors.note}</p>}
                                    </div>

                                    {historyOpen && ruleId && (
                                        <div ref={historyRef}>
                                            <RuleHistoryPanel ruleId={ruleId} />
                                        </div>
                                    )}

                                    <div className="admin-rule-form-footer">
                                        <button type="button" className="btn-new" onClick={onClose} disabled={saving}>Cancel</button>
                                        <div className="admin-rule-form-footer-end">
                                            <button
                                                type="button"
                                                className={`admin-rule-form-history btn-new hover-link btn icon-hover-effect${historyOpen ? ' active' : ''}`}
                                                onClick={() => setHistoryOpen((open) => !open)}
                                                disabled={saving || !isEdit}
                                                aria-expanded={historyOpen}                                                
                                            >
                                                 <InteractiveIcon
                                                    defaultIcon={historyIcon}
                                                    hoverIcon={saving || !isEdit ? undefined : historyIconHover}
                                                    activeIcon=""
                                                    isActive={false}
                                                    alt=""
                                                    className="interactive-icon"
                                                    renderAs="img"
                                                    customStyle={saving || !isEdit ? { cursor: 'default' } : undefined}
                                                />
                                                {historyOpen ? 'Hide history' : 'History'}
                                            </button>
                                            <LoadingButton onClick={() => save()} loading={saving}>
                                                Save
                                            </LoadingButton>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            {replaceDefaultName !== null && (
                <BaseModal
                    isOpen
                    onClose={() => setReplaceDefaultName(null)}
                    zIndex={1080}
                    closeOnBackdrop
                    closeOnEsc
                    showBackdrop
                    width="min(100vw, 420px)"
                    maxWidth="95vw"
                >
                    <div className="admin-group-rule-modal admin-rule-confirm">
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
                            <h5 className="modal-title modal-title-center">Confirm to update</h5>
                            <button type="button" className="btn-close hover-link btn icon-hover-effect" onClick={onClose} disabled={saving} aria-label="Close">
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
                                <div className="modal-body admin-rule-confirm-body">
                                    <p className="admin-rule-confirm-text">
                                        A default rule already exists. Do you want to replace it with this rule?
                                    </p>
                                    <div className="admin-rule-form-footer">
                                        <button type="button" className="btn-new" onClick={() => setReplaceDefaultName(null)}>
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-new btn-new-bg"
                                            onClick={() => {
                                                setReplaceDefaultName(null);
                                                save(true);
                                            }}
                                        >
                                            Replace rule
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </BaseModal>
            )}
        </BaseModal>
    );
};

export default RuleFormModal;