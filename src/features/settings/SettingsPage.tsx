// import InteractiveIcon from "@components/ui/InteractiveIcon";
// import Select2Wrapper from "@components/ui/form/Select2Wrapper";
// import SubmitButton from '@components/ui/form/SubmitButton';
// import RulesList, { type Rule } from '@components/ui/settings/RulesList';
// import SignatureList from '@components/ui/settings/SignatureList';
// import { showError, showSuccess } from '@components/ui/toast/toastNotification';
// import { useMailData } from '@context/MailDataContext';
// import { useMailUI } from '@context/MailUIContext';
// import { useSettings } from '@context/SettingsContext';
// import { useAccount } from '@context/AccountContext';
// import { zodResolver } from '@hookform/resolvers/zod';
// import { pageStyles, usePageStylesheet } from '@hooks/usePageStyleSheet';
// import plusIconHover from "@images/plus-icon-hover.svg";
// import plusIcon from "@images/plus-icon.svg";
// import searchIcon from "@images/search-icon.svg";
// import { deleteRule, deleteSignature, getAllRules, getSettings, saveSettings } from '@services/settings/settingsService';
// import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
// import { Controller, useForm } from 'react-hook-form';
// import { SettingsSchema, type SettingPageFormValues, type Signature } from './settings.schema';

// type ToggleField = 'threadView' | 'notification' | 'enableSignature' | 'enableReplyForwardUse';

// const CkEditorRichText = lazy(() => import('@components/ui/CkEditor/CkEditorRichText'));

// declare global {
//     interface Window {
//         electron?: {
//             ipcRenderer?: {
//                 invoke: (channel: string, ...args: any[]) => Promise<any>;
//             };
//         };
//     }
// }

// function SettingsPage() {
//     usePageStylesheet([pageStyles.settingsCss]);
//     const { setBoxName, setActiveEmailMessageId, setEmailDetailSelected } = useMailData();
//     const { openModal, setIsMailListOpen, activeModals, setSidebarKeyboardFocusId, returnKeyboardFocusToSidebar } = useMailUI();
//     const { updateSettings } = useSettings();
//     const { activeAccountId } = useAccount();
//     const [signatures, setSignatures] = useState<Signature[]>([]);
//     const [selectedSignature, setSelectedSignature] = useState<Signature | null>(null);
//     const [rules, setRules] = useState<any[]>([]);
//     const [signatureSearch, setSignatureSearch] = useState('');
//     // const folderInputRef = useRef<HTMLInputElement>(null);

//     const {
//         control,
//         handleSubmit,
//         reset,
//     } = useForm<SettingPageFormValues>({
//         resolver: zodResolver(SettingsSchema as any),
//         mode: "onSubmit",
//         defaultValues: {
//             undoSendPeriod: 0,
//             maximumPageSize: 20,
//             markAsReadDelay: 0,
//             recoveryEmail: "",
//             enableSignature: false,
//             enableReplyForwardUse: false,
//             threadView: true,
//             downloadLocation: "",
//             notification: true,
//             body: "",
//         },
//     });

//     const loadSettings = useCallback(async () => {
//         try {
//             const response = await getSettings();
//             const defaultSignature = response.data.signatures?.find((sig: Signature) => sig.isDefault);
//             setSignatures(response.data.signatures ?? []);
//             setSelectedSignature(defaultSignature ?? null);

//             const rawPageSize = response.data.pageSize;
//             const pageSize = typeof rawPageSize === 'number'
//                 ? rawPageSize
//                 : Number(rawPageSize);
//             const safePageSize = Number.isFinite(pageSize) ? pageSize : 20;

//             updateSettings({
//                 undoSendPeriod: response.data.undoSendPeriod ?? 0,
//                 pageSize: safePageSize,
//                 enableSignature: response.data.enableSignature ?? false,
//                 enableReplyForwardUse: response.data.enableReplyForwardUse ?? false,
//                 threadView: response.data.threadView ?? true,
//                 downloadLocation: response.data.downloadLocation ?? '',
//                 notification: response.data.notification ?? true,
//                 recoveryEmail: response.data.recoveryEmail ?? '',
//                 markAsReadDelay: response.data.markAsReadDelay ?? 0
//             });

//             reset({
//                 undoSendPeriod: response.data.undoSendPeriod ?? 0,
//                 markAsReadDelay: response.data.markAsReadDelay ?? 0,
//                 maximumPageSize: safePageSize,
//                 recoveryEmail: response.data.recoveryEmail ?? '',
//                 enableSignature: response.data.enableSignature ?? false,
//                 signatureId: defaultSignature?.id ?? '',
//                 enableReplyForwardUse: response.data.enableReplyForwardUse ?? false,
//                 threadView: response.data.threadView ?? true,
//                 downloadLocation: response.data.downloadLocation ?? '',
//                 notification: response.data.notification ?? true,
//                 body: defaultSignature?.body ?? response.data.body ?? ''
//             });
//         } catch (error) {
//             console.error('Failed to load settings', error);
//             setSignatures([]);
//             setSelectedSignature(null);
//         }
//     }, [reset, updateSettings]);

//     const loadRules = useCallback(async () => {
//         try {
//             const response = await getAllRules();
//             if (response.statusCode === 200) {
//                 setRules(response.data ?? []);
//             } else {
//                 setRules([]);
//             }
//         }
//         catch (error) {
//             console.error('Failed to load settings', error);
//             setRules([]);
//         }
//     }, []);

//     useEffect(() => {
//         setBoxName('settings');
//         // Clear open-mail mobile state so the header/sidebar toggle stays visible
//         setActiveEmailMessageId(null);
//         setEmailDetailSelected(null);
//         setIsMailListOpen(true);
//     }, [setBoxName, setActiveEmailMessageId, setEmailDetailSelected, setIsMailListOpen]);

//     useEffect(() => {
//         setSignatures([]);
//         setSelectedSignature(null);
//         setRules([]);
//         setSignatureSearch('');
//         void loadSettings();
//         void loadRules();
//         // Only refetch when the active mailbox changes — not when loader identities change.
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [activeAccountId]);

//     // ─── Keyboard: Right / Left travel across the settings fields ───
//     // Order (DOM order): Emails per page → Mark as read delay → Undo send period → Recovery email.
//     const generalFieldsRef = useRef<HTMLDivElement>(null);
//     const activeModalsRef = useRef(activeModals);
//     const returnToSidebarRef = useRef(returnKeyboardFocusToSidebar);
//     const setSidebarFocusRef = useRef(setSidebarKeyboardFocusId);
//     activeModalsRef.current = activeModals;
//     returnToSidebarRef.current = returnKeyboardFocusToSidebar;
//     setSidebarFocusRef.current = setSidebarKeyboardFocusId;

//     useEffect(() => {
//         const getFieldInputs = (): HTMLInputElement[] => {
//             const root = generalFieldsRef.current;
//             if (!root) return [];
//             return Array.from(root.querySelectorAll<HTMLElement>('[data-settings-nav-field]'))
//                 .map((wrapper) => wrapper.querySelector<HTMLInputElement>('input'))
//                 .filter((input): input is HTMLInputElement => Boolean(input));
//         };

//         const isTextInput = (el: HTMLInputElement) =>
//             el.id === 'recoveryEmail';

//         const isTypingOutsideFields = (el: Element | null) => {
//             if (!(el instanceof HTMLElement)) return false;
//             if (el.isContentEditable) return true;
//             return Boolean(el.closest('input, textarea, select, [contenteditable="true"], .ck-editor, .ck-content'));
//         };

//         const focusField = (input: HTMLInputElement) => {
//             input.focus();
//             if (isTextInput(input)) {
//                 const end = input.value.length;
//                 input.setSelectionRange(end, end);
//             }
//             input.closest('[data-settings-nav-field]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
//         };

//         const onKeyDown = (event: KeyboardEvent) => {
//             const isRight = event.key === 'ArrowRight' || event.key === 'Right';
//             const isLeft = event.key === 'ArrowLeft' || event.key === 'Left';
//             const isEnter = event.key === 'Enter';
//             if (!isRight && !isLeft && !isEnter) return;
//             if (event.defaultPrevented) return;
//             if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
//             if (activeModalsRef.current.length > 0) return;
//             // An open dropdown menu keeps its own keys (Enter picks the option).
//             if (document.querySelector('.react-select__menu')) return;

//             const inputs = getFieldInputs();
//             if (inputs.length === 0) return;

//             const active = document.activeElement;
//             const index = inputs.findIndex((input) => input === active);

//             // Enter on a field (dropdown closed) → Save, same as clicking the button.
//             if (isEnter) {
//                 if (index < 0 || event.repeat) return;
//                 event.preventDefault(); // also stops the Recovery mail <form> from submitting/reloading
//                 event.stopPropagation();
//                 document
//                     .querySelector<HTMLButtonElement>('.setting-footer-btn button')
//                     ?.click();
//                 return;
//             }

//             // Text field: arrows move the caret; only leave the field at its edges.
//             if (index >= 0 && isTextInput(inputs[index])) {
//                 const input = inputs[index];
//                 const { selectionStart, selectionEnd, value } = input;
//                 if (selectionStart !== selectionEnd) return;
//                 if (isRight && selectionEnd !== value.length) return;
//                 if (isLeft && selectionStart !== 0) return;
//             }

//             if (isRight) {
//                 if (index < 0) {
//                     // Enter the fields from the sidebar / page — not from another input or editor.
//                     if (isTypingOutsideFields(active)) return;
//                     event.preventDefault();
//                     event.stopPropagation();
//                     setSidebarFocusRef.current(null);
//                     focusField(inputs[0]);
//                     return;
//                 }
//                 event.preventDefault();
//                 event.stopPropagation();
//                 if (index < inputs.length - 1) focusField(inputs[index + 1]);
//                 return;
//             }

//             // Left
//             if (index < 0) return;
//             event.preventDefault();
//             event.stopPropagation();
//             if (index > 0) {
//                 focusField(inputs[index - 1]);
//             } else {
//                 // First field → back to the sidebar browse highlight.
//                 inputs[index].blur();
//                 returnToSidebarRef.current();
//             }
//         };

//         window.addEventListener('keydown', onKeyDown, true);
//         return () => window.removeEventListener('keydown', onKeyDown, true);
//     }, []);

//     async function resetSignatureSettings() {
//         const response = await getSettings();
//         const defaultSignature = response.data.signatures?.find((sig: Signature) => sig.isDefault);
//         setSignatures(response.data.signatures ?? []);
//         setSelectedSignature(defaultSignature ?? null);
//     }

//     const handleCreateSignature = () => {
//         openModal('createSignature', {
//             onSuccess: async () => {
//                 resetSignatureSettings();
//             }
//         });
//     };

//     const handleSelectSignature = (id: string) => {
//         const signature = signatures.find(sig => sig.id === id) || null;
//         setSelectedSignature(signature);

//         if (signature) {
//             // Update editor body when signature changes
//             reset(prev => ({ ...prev, body: signature.body }));
//         }
//     };

//     function handleEdit(id: string) {
//         let signature: any = signatures.find(sig => sig.id === id) || null;
//         signature.isEdit = true;
//         const editSignatureProps = {
//             isEdit: true,
//             signatureId: signature.id,
//             signatureName: signature.name,
//             isDefaultSignature: signature.isDefault,
//         }
//         openModal('createSignature', {
//             ...editSignatureProps,
//             onSuccess: async () => {
//                 resetSignatureSettings();
//             }
//         })
//     }

//     async function handleEditRule(rule: Rule) {
//         openModal('editRule', {
//             rule,
//             onSuccess: () => loadRules(),
//         });
//     }

//     async function handleDelete(id: string) {
//         const response = await deleteSignature({ signatureId: id });
//         if (response.statusCode === 200) {
//             showSuccess("Signature deleted successfully");
//             resetSignatureSettings();
//             loadSettings();
//         }
//         else {
//             showError(response.message);
//         }
//     }

//     async function onSubmit(data: SettingPageFormValues) {
//         try {
//             let payload = {
//                 ...data,
//                 pageSize: data.maximumPageSize,
//                 signatureBody: data.body || '',
//                 signatureId: data.signatureId || '',
//                 recoveryEmail: data.recoveryEmail || '',
//                 signatures: undefined,
//                 threadView: data.threadView,
//                 downloadLocation: data.downloadLocation || '',
//                 notification: data.notification
//             };
//             payload.signatureId = selectedSignature?.id || '';
//             const response = await saveSettings(payload);
//             if (response.statusCode === 200) {
//                 showSuccess("Settings saved successfully");
//                 resetSignatureSettings();
//                 updateSettings({
//                     undoSendPeriod: data.undoSendPeriod,
//                     pageSize: data.maximumPageSize,
//                     enableSignature: data.enableSignature,
//                     enableReplyForwardUse: data.enableReplyForwardUse,
//                     threadView: data.threadView,
//                     downloadLocation: data.downloadLocation || '',
//                     notification: data.notification,
//                     recoveryEmail: data.recoveryEmail || '',
//                     markAsReadDelay: data.markAsReadDelay
//                 });
//             }
//             else {
//                 showError("Failed to save settings");
//             }
//         } catch (error) {
//             console.error('Error saving settings:', error);
//             showError("An error occurred while saving settings");
//         }
//     }

//     async function handleDeleteRule(ruleId: string) {
//         const response = await deleteRule({ ruleId: ruleId });
//         if (response.statusCode === 200) {
//             showSuccess("Rule deleted successfully");
//             loadRules();
//         }
//         else {
//             showError(response.message);
//         }
//     }

//     const setupDeleteConfirmation = (ruleId: string) => {
//         openModal('confirmDelete', {
//             onConfirm: () => handleDeleteRule(ruleId)
//         })
//     }

//     // ─── Folder Picker Logic ───────────────────────────────────────────
//     // const handleFolderPick = async () => {
//     //     // 1. Browser FIRST
//     //     if ('showDirectoryPicker' in window) {
//     //         try {
//     //             const dirHandle = await (window as Window & {
//     //                 showDirectoryPicker: () => Promise<FileSystemDirectoryHandle>;
//     //             }).showDirectoryPicker();

//     //             // UI
//     //             setValue('downloadLocation', dirHandle.name, { shouldDirty: true });

//     //             showSuccess(`Download folder set to "${dirHandle.name}"`);

//     //             return;
//     //         } catch (err: any) {
//     //             if (err?.name !== 'AbortError') {
//     //                 console.error(err);
//     //                 showError('Could not open folder picker');
//     //             }
//     //             return;
//     //         }
//     //     }

//     //     // 2. Electron (no restriction)
//     //     if (window.electron?.ipcRenderer) {
//     //         try {
//     //             const result = await window.electron.ipcRenderer.invoke('show-open-dialog', {
//     //                 properties: ['openDirectory'],
//     //                 title: 'Select Download Folder',
//     //             });

//     //             if (!result.canceled && result.filePaths.length > 0) {
//     //                 const fullPath = result.filePaths[0];

//     //                 // Electron → can persist
//     //                 localStorage.setItem('downloadDirPath', fullPath);

//     //                 setValue('downloadLocation', fullPath, { shouldDirty: true });

//     //                 showSuccess(`Download folder set`);
//     //             }
//     //         } catch (err) {
//     //             console.error(err);
//     //             showError('Could not open folder picker');
//     //         }
//     //         return;
//     //     }

//     //     // 3. Fallback
//     //     folderInputRef.current?.click();
//     // };
//     // ──────────────────────────────────────────────────────────────────

//     const renderToggle = (name: ToggleField, id: string) => (
//         <div className="switch-toggale settings-switch">
//             <Controller
//                 name={name}
//                 control={control}
//                 render={({ field }) => (
//                     <input
//                         type="checkbox"
//                         checked={Boolean(field.value)}
//                         onChange={(e) => field.onChange(e.target.checked)}
//                         ref={field.ref}
//                         name={field.name}
//                         id={id}
//                     />
//                 )}
//             />
//             <label htmlFor={id} className="switch-label">Toggle</label>
//         </div>
//     );

//     const renderSelect = (
//         name: 'undoSendPeriod' | 'maximumPageSize' | 'markAsReadDelay',
//         options: { label: string; value: string }[],
//         sizeClass: string,
//     ) => (
//         <div className={`input-control settings-select ${sizeClass}`} data-settings-nav-field>
//             <Controller
//                 name={name}
//                 control={control}
//                 render={({ field }) => (
//                     <Select2Wrapper
//                         value={field.value?.toString() || null}
//                         onChange={(val: string | null) => {
//                             field.onChange(val != null ? Number(val) : null)
//                         }}
//                         options={options}
//                         isMulti={false}
//                         typeable={false}
//                     />
//                 )}
//             />
//         </div>
//     );

//     const normalizedSignatureSearch = signatureSearch.trim().toLowerCase();
//     const visibleSignatures = normalizedSignatureSearch
//         ? signatures.filter(sig => sig.name.toLowerCase().includes(normalizedSignatureSearch))
//         : signatures;

//     return (
//         <div>
//             <div id="settingsContainer" className="settings-container setting-main-section-left">
//                 <div className="settings-v2" ref={generalFieldsRef}>
//                     {/* ─── General ─── */}
//                     <section className="settings-section setting-features-select-2">
//                         <div className="single-header blue-line-aft">
//                             <h2 className="box-title">General</h2>
//                         </div>
//                         <div className="settings-row">
//                             <div className="settings-row-text">
//                                 <span className="settings-row-title">Emails per page</span>
//                                 <span className="settings-row-desc">Choose how many emails appear on each page</span>
//                             </div>
//                             {renderSelect('maximumPageSize', [
//                                 { label: "10", value: "10" },
//                                 { label: "15", value: "15" },
//                                 { label: "20", value: "20" },
//                                 { label: "25", value: "25" },
//                                 { label: "30", value: "30" },
//                             ], 'settings-select-sm')}
//                         </div>
//                         <div className="settings-row">
//                             <div className="settings-row-text">
//                                 <span className="settings-row-title">Mark as read after a delay</span>
//                                 <span className="settings-row-desc">Automatically mark an email as read after it is opened.</span>
//                             </div>
//                             {renderSelect('markAsReadDelay', [
//                                 { label: "Immediately", value: "0" },
//                                 { label: "After 1 second", value: "1" },
//                                 { label: "After 3 second", value: "3" },
//                                 { label: "After 20 second", value: "20" },
//                                 { label: "Never", value: "-1" },
//                             ], 'settings-select-md')}
//                         </div>
//                         <div className="settings-row">
//                             <div className="settings-row-text">
//                                 <span className="settings-row-title">Undo send period</span>
//                                 <span className="settings-row-desc">How long you can cancel an email after sending it. (Seconds)</span>
//                             </div>
//                             {renderSelect('undoSendPeriod', [
//                                 { label: "0", value: "0" },
//                                 { label: "5", value: "5" },
//                                 { label: "10", value: "10" },
//                                 { label: "30", value: "30" },
//                             ], 'settings-select-sm')}
//                         </div>
//                         <div className="settings-row">
//                             <div className="settings-row-text">
//                                 <span className="settings-row-title">Enable Conversation View</span>
//                                 <span className="settings-row-desc">Group related emails and replies into a single conversation thread.</span>
//                             </div>
//                             {renderToggle('threadView', 'threadView')}
//                         </div>
//                     </section>

//                     {/* ─── Notification ─── */}
//                     <section className="settings-section">
//                         <div className="single-header blue-line-aft">
//                             <h2 className="box-title">Notification</h2>
//                         </div>
//                         <div className="settings-row">
//                             <div className="settings-row-text">
//                                 <span className="settings-row-title">Enable email notification</span>
//                                 <span className="settings-row-desc">Display notifications for new emails.</span>
//                             </div>
//                             {renderToggle('notification', 'notification')}
//                         </div>
//                     </section>

//                     {/* ─── Recovery ─── */}
//                     <section className="settings-section">
//                         <div className="single-header blue-line-aft">
//                             <h2 className="box-title">Recovery</h2>
//                         </div>
//                         <div className="settings-row">
//                             <div className="settings-row-text">
//                                 <span className="settings-row-title">Recovery email</span>
//                                 <span className="settings-row-desc">Add an email address for account recovery.</span>
//                             </div>
//                             <div className="input-control settings-input" data-settings-nav-field>
//                                 <Controller
//                                     name="recoveryEmail" control={control}
//                                     render={({ field }) => (
//                                         <input
//                                             type="text"
//                                             id="recoveryEmail"
//                                             className="form-control"
//                                             placeholder="enter email"
//                                             {...field}
//                                         />
//                                     )}
//                                 />
//                             </div>
//                         </div>
//                     </section>

//                     {/* ─── Signature ─── */}
//                     <section className="settings-section">
//                         <div className="single-header blue-line-aft">
//                             <h2 className="box-title">Signature</h2>
//                         </div>
//                         <div className="settings-row">
//                             <div className="settings-row-text">
//                                 <span className="settings-row-title">Enable email signature</span>
//                             </div>
//                             {renderToggle('enableSignature', 'enableSignature')}
//                         </div>
//                         <div className="settings-row settings-row-block">
//                             <div className="settings-signature-toolbar">
//                                 <div className="settings-search">
//                                     <img src={searchIcon} alt="" width={16} height={16} />
//                                     <input
//                                         type="text"
//                                         className="form-control"
//                                         placeholder="Search"
//                                         value={signatureSearch}
//                                         onChange={(e) => setSignatureSearch(e.target.value)}
//                                     />
//                                 </div>
//                                 <button type="button" className="btn-new hover-link settings-add-btn" onClick={handleCreateSignature}>
//                                     <InteractiveIcon
//                                         defaultIcon={plusIcon}
//                                         hoverIcon={plusIconHover}
//                                         activeIcon=""
//                                         isActive={false}
//                                         alt=""
//                                         className="interactive-icon hover-image"
//                                         renderAs="img"
//                                         tooltip=""
//                                     />
//                                     Add signature
//                                 </button>
//                             </div>
//                             <div className="signature-table-new settings-signature-table">
//                                 <table className="table">
//                                     <thead>
//                                         <tr>
//                                             <th className="signature-col-no"><div className="setting-th-head">No.</div></th>
//                                             <th className="signature-col-title"><div className="setting-th-head">Title</div></th>
//                                             <th className="signature-col-badge"></th>
//                                             <th className="signature-col-action"><div className="setting-th-head">Action</div></th>
//                                         </tr>
//                                     </thead>
//                                     <tbody id="signatureTableBody">
//                                         <SignatureList
//                                             signatures={visibleSignatures}
//                                             selectedSignatureId={selectedSignature?.id ?? null}
//                                             onSelect={handleSelectSignature}
//                                             onEdit={handleEdit}
//                                             onDelete={handleDelete}
//                                             emptyText={normalizedSignatureSearch ? "No matching signatures" : "No signatures found"}
//                                         />
//                                     </tbody>
//                                 </table>
//                             </div>
//                             {signatures.length > 0 && selectedSignature && (
//                                 <div className="setting-quill settings-signature-editor">
//                                     <div className="settings-row-desc mb-2">
//                                         Editing: <strong>{selectedSignature.name}</strong>
//                                     </div>
//                                     <Controller
//                                         name="body"
//                                         control={control}
//                                         render={({ field }) => (
//                                             <Suspense fallback={<div className="form-control" style={{ height: '200px' }}>Loading editor...</div>}>
//                                                 <CkEditorRichText
//                                                     id="compose-email-body"
//                                                     value={field.value}
//                                                     onChange={field.onChange}
//                                                     variant="settings"
//                                                 />
//                                             </Suspense>
//                                         )}
//                                     />
//                                 </div>
//                             )}
//                         </div>
//                         <div className="settings-row">
//                             <div className="settings-row-text">
//                                 <span className="settings-row-title">Enable email signature on reply/forward use</span>
//                             </div>
//                             {renderToggle('enableReplyForwardUse', 'enableReplyForwardUse')}
//                         </div>
//                     </section>

//                     {/* ─── Filters ─── */}
//                     <section className="settings-section">
//                         <div className="single-header blue-line-aft">
//                             <h2 className="box-title">Filters</h2>
//                         </div>
//                         <div className="settings-row settings-row-block">
//                             <span className="settings-row-desc">Control what happens when emails match your filters</span>
//                             <div className="filter-blocked-sec mt-2">
//                                 <RulesList rules={rules} onEdit={handleEditRule} onDelete={setupDeleteConfirmation} />
//                             </div>
//                         </div>
//                     </section>
//                 </div>
//             </div>
//             <div className="setting-footer-btn">
//                 <SubmitButton className="btn-new btn-new-bg loading-spinner"
//                     onClick={handleSubmit(onSubmit, (errors: any) => {
//                         console.log('SUBMIT BLOCKED BY ERRORS:', errors);
//                     })}
//                 >
//                     Save
//                 </SubmitButton>
//             </div>
//         </div>
//     )

// }

// export default SettingsPage;




import InteractiveIcon from "@components/ui/InteractiveIcon";
import Select2Wrapper from "@components/ui/form/Select2Wrapper";
import SubmitButton from '@components/ui/form/SubmitButton';
import RulesList, { type Rule } from '@components/ui/settings/RulesList';
import SignatureList from '@components/ui/settings/SignatureList';
import { showError, showSuccess } from '@components/ui/toast/toastNotification';
import { useMailData } from '@context/MailDataContext';
import { useMailUI } from '@context/MailUIContext';
import { useSettings } from '@context/SettingsContext';
import { useAccount } from '@context/AccountContext';
import { zodResolver } from '@hookform/resolvers/zod';
import { pageStyles, usePageStylesheet } from '@hooks/usePageStyleSheet';
import plusIconHover from "@images/plus-icon-hover.svg";
import plusIcon from "@images/plus-icon.svg";
import searchIcon from "@images/search-icon.svg";
import { deleteRule, deleteSignature, getAllRules, getSettings, reRequestRuleForward, saveSettings } from '@services/settings/settingsService';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { SettingsSchema, type SettingPageFormValues, type Signature } from './settings.schema';

type ToggleField = 'threadView' | 'notification' | 'enableSignature' | 'enableReplyForwardUse';

const CkEditorRichText = lazy(() => import('@components/ui/CkEditor/CkEditorRichText'));

declare global {
    interface Window {
        electron?: {
            ipcRenderer?: {
                invoke: (channel: string, ...args: any[]) => Promise<any>;
            };
        };
    }
}

function SettingsPage() {
    usePageStylesheet([pageStyles.settingsCss]);
    const { setBoxName, setActiveEmailMessageId, setEmailDetailSelected } = useMailData();
    const { openModal, setIsMailListOpen, activeModals, setSidebarKeyboardFocusId, returnKeyboardFocusToSidebar } = useMailUI();
    const { updateSettings } = useSettings();
    const { activeAccountId } = useAccount();
    const [signatures, setSignatures] = useState<Signature[]>([]);
    const [selectedSignature, setSelectedSignature] = useState<Signature | null>(null);
    const [rules, setRules] = useState<any[]>([]);
    const [reRequestingForwardKey, setReRequestingForwardKey] = useState<string | null>(null);
    const [signatureSearch, setSignatureSearch] = useState('');
    // const folderInputRef = useRef<HTMLInputElement>(null);

    const {
        control,
        handleSubmit,
        reset,
    } = useForm<SettingPageFormValues>({
        resolver: zodResolver(SettingsSchema as any),
        mode: "onSubmit",
        defaultValues: {
            undoSendPeriod: 0,
            maximumPageSize: 20,
            markAsReadDelay: 0,
            recoveryEmail: "",
            enableSignature: false,
            enableReplyForwardUse: false,
            threadView: true,
            downloadLocation: "",
            notification: true,
            body: "",
        },
    });

    const loadSettings = useCallback(async () => {
        try {
            const response = await getSettings();
            const defaultSignature = response.data.signatures?.find((sig: Signature) => sig.isDefault);
            setSignatures(response.data.signatures ?? []);
            setSelectedSignature(defaultSignature ?? null);

            const rawPageSize = response.data.pageSize;
            const pageSize = typeof rawPageSize === 'number'
                ? rawPageSize
                : Number(rawPageSize);
            const safePageSize = Number.isFinite(pageSize) ? pageSize : 20;

            updateSettings({
                undoSendPeriod: response.data.undoSendPeriod ?? 0,
                pageSize: safePageSize,
                enableSignature: response.data.enableSignature ?? false,
                enableReplyForwardUse: response.data.enableReplyForwardUse ?? false,
                threadView: response.data.threadView ?? true,
                downloadLocation: response.data.downloadLocation ?? '',
                notification: response.data.notification ?? true,
                recoveryEmail: response.data.recoveryEmail ?? '',
                markAsReadDelay: response.data.markAsReadDelay ?? 0
            });

            reset({
                undoSendPeriod: response.data.undoSendPeriod ?? 0,
                markAsReadDelay: response.data.markAsReadDelay ?? 0,
                maximumPageSize: safePageSize,
                recoveryEmail: response.data.recoveryEmail ?? '',
                enableSignature: response.data.enableSignature ?? false,
                signatureId: defaultSignature?.id ?? '',
                enableReplyForwardUse: response.data.enableReplyForwardUse ?? false,
                threadView: response.data.threadView ?? true,
                downloadLocation: response.data.downloadLocation ?? '',
                notification: response.data.notification ?? true,
                body: defaultSignature?.body ?? response.data.body ?? ''
            });
        } catch (error) {
            console.error('Failed to load settings', error);
            setSignatures([]);
            setSelectedSignature(null);
        }
    }, [reset, updateSettings]);

    const loadRules = useCallback(async () => {
        try {
            const response = await getAllRules();
            if (response.statusCode === 200) {
                setRules(response.data ?? []);
            } else {
                setRules([]);
            }
        }
        catch (error) {
            console.error('Failed to load settings', error);
            setRules([]);
        }
    }, []);

    useEffect(() => {
        setBoxName('settings');
        // Clear open-mail mobile state so the header/sidebar toggle stays visible
        setActiveEmailMessageId(null);
        setEmailDetailSelected(null);
        setIsMailListOpen(true);
    }, [setBoxName, setActiveEmailMessageId, setEmailDetailSelected, setIsMailListOpen]);

    useEffect(() => {
        setSignatures([]);
        setSelectedSignature(null);
        setRules([]);
        setSignatureSearch('');
        void loadSettings();
        void loadRules();
        // Only refetch when the active mailbox changes — not when loader identities change.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeAccountId]);

    // ─── Keyboard: Right / Left travel across the settings fields ───
    // Order (DOM order): Emails per page → Mark as read delay → Undo send period → Recovery email.
    const generalFieldsRef = useRef<HTMLDivElement>(null);
    const activeModalsRef = useRef(activeModals);
    const returnToSidebarRef = useRef(returnKeyboardFocusToSidebar);
    const setSidebarFocusRef = useRef(setSidebarKeyboardFocusId);
    activeModalsRef.current = activeModals;
    returnToSidebarRef.current = returnKeyboardFocusToSidebar;
    setSidebarFocusRef.current = setSidebarKeyboardFocusId;

    useEffect(() => {
        const getFieldInputs = (): HTMLInputElement[] => {
            const root = generalFieldsRef.current;
            if (!root) return [];
            return Array.from(root.querySelectorAll<HTMLElement>('[data-settings-nav-field]'))
                .map((wrapper) => wrapper.querySelector<HTMLInputElement>('input'))
                .filter((input): input is HTMLInputElement => Boolean(input));
        };

        const isTextInput = (el: HTMLInputElement) =>
            el.id === 'recoveryEmail';

        const isTypingOutsideFields = (el: Element | null) => {
            if (!(el instanceof HTMLElement)) return false;
            if (el.isContentEditable) return true;
            return Boolean(el.closest('input, textarea, select, [contenteditable="true"], .ck-editor, .ck-content'));
        };

        const focusField = (input: HTMLInputElement) => {
            input.focus();
            if (isTextInput(input)) {
                const end = input.value.length;
                input.setSelectionRange(end, end);
            }
            input.closest('[data-settings-nav-field]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        };

        const onKeyDown = (event: KeyboardEvent) => {
            const isRight = event.key === 'ArrowRight' || event.key === 'Right';
            const isLeft = event.key === 'ArrowLeft' || event.key === 'Left';
            const isEnter = event.key === 'Enter';
            if (!isRight && !isLeft && !isEnter) return;
            if (event.defaultPrevented) return;
            if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
            if (activeModalsRef.current.length > 0) return;
            // An open dropdown menu keeps its own keys (Enter picks the option).
            if (document.querySelector('.react-select__menu')) return;

            const inputs = getFieldInputs();
            if (inputs.length === 0) return;

            const active = document.activeElement;
            const index = inputs.findIndex((input) => input === active);

            // Enter on a field (dropdown closed) → Save, same as clicking the button.
            if (isEnter) {
                if (index < 0 || event.repeat) return;
                event.preventDefault(); // also stops the Recovery mail <form> from submitting/reloading
                event.stopPropagation();
                document
                    .querySelector<HTMLButtonElement>('.settings-footer button')
                    ?.click();
                return;
            }

            // Text field: arrows move the caret; only leave the field at its edges.
            if (index >= 0 && isTextInput(inputs[index])) {
                const input = inputs[index];
                const { selectionStart, selectionEnd, value } = input;
                if (selectionStart !== selectionEnd) return;
                if (isRight && selectionEnd !== value.length) return;
                if (isLeft && selectionStart !== 0) return;
            }

            if (isRight) {
                if (index < 0) {
                    // Enter the fields from the sidebar / page — not from another input or editor.
                    if (isTypingOutsideFields(active)) return;
                    event.preventDefault();
                    event.stopPropagation();
                    setSidebarFocusRef.current(null);
                    focusField(inputs[0]);
                    return;
                }
                event.preventDefault();
                event.stopPropagation();
                if (index < inputs.length - 1) focusField(inputs[index + 1]);
                return;
            }

            // Left
            if (index < 0) return;
            event.preventDefault();
            event.stopPropagation();
            if (index > 0) {
                focusField(inputs[index - 1]);
            } else {
                // First field → back to the sidebar browse highlight.
                inputs[index].blur();
                returnToSidebarRef.current();
            }
        };

        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, []);

    async function resetSignatureSettings() {
        const response = await getSettings();
        const defaultSignature = response.data.signatures?.find((sig: Signature) => sig.isDefault);
        setSignatures(response.data.signatures ?? []);
        setSelectedSignature(defaultSignature ?? null);
    }

    const handleCreateSignature = () => {
        openModal('createSignature', {
            onSuccess: async () => {
                resetSignatureSettings();
            }
        });
    };

    const handleSelectSignature = (id: string) => {
        const signature = signatures.find(sig => sig.id === id) || null;
        setSelectedSignature(signature);

        if (signature) {
            // Update editor body when signature changes
            reset(prev => ({ ...prev, body: signature.body }));
        }
    };

    function handleEdit(id: string) {
        let signature: any = signatures.find(sig => sig.id === id) || null;
        signature.isEdit = true;
        const editSignatureProps = {
            isEdit: true,
            signatureId: signature.id,
            signatureName: signature.name,
            isDefaultSignature: signature.isDefault,
        }
        openModal('createSignature', {
            ...editSignatureProps,
            onSuccess: async () => {
                resetSignatureSettings();
            }
        })
    }

    async function handleEditRule(rule: Rule) {
        openModal('editRule', {
            rule,
            onSuccess: () => loadRules(),
        });
    }

    async function handleReRequestForward(rule: Rule, email: string) {
        const key = `${rule._id}:${email}`;
        setReRequestingForwardKey(key);
        try {
            const response = await reRequestRuleForward({ ruleId: rule._id, email });
            if (response?.statusCode === 200) {
                showSuccess(`Re-requested forwarding approval for ${email}`);
                await loadRules();
            } else {
                showError(response?.message || response?.data?.message || 'Failed to re-request forwarding approval');
            }
        } catch {
            showError('Failed to re-request forwarding approval');
        } finally {
            setReRequestingForwardKey(null);
        }
    }

    async function handleDelete(id: string) {
        const response = await deleteSignature({ signatureId: id });
        if (response.statusCode === 200) {
            showSuccess("Signature deleted successfully");
            resetSignatureSettings();
            loadSettings();
        }
        else {
            showError(response.message);
        }
    }

    async function onSubmit(data: SettingPageFormValues) {
        try {
            let payload = {
                ...data,
                pageSize: data.maximumPageSize,
                signatureBody: data.body || '',
                signatureId: data.signatureId || '',
                recoveryEmail: data.recoveryEmail || '',
                signatures: undefined,
                threadView: data.threadView,
                downloadLocation: data.downloadLocation || '',
                notification: data.notification
            };
            payload.signatureId = selectedSignature?.id || '';
            const response = await saveSettings(payload);
            if (response.statusCode === 200) {
                showSuccess("Settings saved successfully");
                resetSignatureSettings();
                updateSettings({
                    undoSendPeriod: data.undoSendPeriod,
                    pageSize: data.maximumPageSize,
                    enableSignature: data.enableSignature,
                    enableReplyForwardUse: data.enableReplyForwardUse,
                    threadView: data.threadView,
                    downloadLocation: data.downloadLocation || '',
                    notification: data.notification,
                    recoveryEmail: data.recoveryEmail || '',
                    markAsReadDelay: data.markAsReadDelay
                });
            }
            else {
                showError("Failed to save settings");
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            showError("An error occurred while saving settings");
        }
    }

    async function handleDeleteRule(ruleId: string) {
        const response = await deleteRule({ ruleId: ruleId });
        if (response.statusCode === 200) {
            showSuccess("Rule deleted successfully");
            loadRules();
        }
        else {
            showError(response.message);
        }
    }

    const setupDeleteConfirmation = (ruleId: string) => {
        openModal('confirmDelete', {
            onConfirm: () => handleDeleteRule(ruleId)
        })
    }

    // ─── Folder Picker Logic ───────────────────────────────────────────
    // const handleFolderPick = async () => {
    //     // 1. Browser FIRST
    //     if ('showDirectoryPicker' in window) {
    //         try {
    //             const dirHandle = await (window as Window & {
    //                 showDirectoryPicker: () => Promise<FileSystemDirectoryHandle>;
    //             }).showDirectoryPicker();

    //             // UI
    //             setValue('downloadLocation', dirHandle.name, { shouldDirty: true });

    //             showSuccess(`Download folder set to "${dirHandle.name}"`);

    //             return;
    //         } catch (err: any) {
    //             if (err?.name !== 'AbortError') {
    //                 console.error(err);
    //                 showError('Could not open folder picker');
    //             }
    //             return;
    //         }
    //     }

    //     // 2. Electron (no restriction)
    //     if (window.electron?.ipcRenderer) {
    //         try {
    //             const result = await window.electron.ipcRenderer.invoke('show-open-dialog', {
    //                 properties: ['openDirectory'],
    //                 title: 'Select Download Folder',
    //             });

    //             if (!result.canceled && result.filePaths.length > 0) {
    //                 const fullPath = result.filePaths[0];

    //                 // Electron → can persist
    //                 localStorage.setItem('downloadDirPath', fullPath);

    //                 setValue('downloadLocation', fullPath, { shouldDirty: true });

    //                 showSuccess(`Download folder set`);
    //             }
    //         } catch (err) {
    //             console.error(err);
    //             showError('Could not open folder picker');
    //         }
    //         return;
    //     }

    //     // 3. Fallback
    //     folderInputRef.current?.click();
    // };
    // ──────────────────────────────────────────────────────────────────

    const renderToggle = (name: ToggleField, id: string) => (
        <div className="settings-switch">
            <Controller
                name={name}
                control={control}
                render={({ field }) => (
                    <input
                        type="checkbox"
                        checked={Boolean(field.value)}
                        onChange={(e) => field.onChange(e.target.checked)}
                        ref={field.ref}
                        name={field.name}
                        id={id}
                    />
                )}
            />
            <label htmlFor={id} className="switch-label">Toggle</label>
        </div>
    );

    const renderSelect = (
        name: 'undoSendPeriod' | 'maximumPageSize' | 'markAsReadDelay',
        options: { label: string; value: string }[],
        sizeClass: string,
    ) => (
        <div className={`input-control settings-select ${sizeClass}`} data-settings-nav-field>
            <Controller
                name={name}
                control={control}
                render={({ field }) => (
                    <Select2Wrapper
                        value={field.value?.toString() || null}
                        onChange={(val: string | null) => {
                            field.onChange(val != null ? Number(val) : null)
                        }}
                        options={options}
                        isMulti={false}
                        typeable={false}
                    />
                )}
            />
        </div>
    );

    const normalizedSignatureSearch = signatureSearch.trim().toLowerCase();
    const visibleSignatures = normalizedSignatureSearch
        ? signatures.filter(sig => sig.name.toLowerCase().includes(normalizedSignatureSearch))
        : signatures;

    return (
        <div>
            <div id="settingsContainer" className="settings-container setting-main-section-left">
                <div className="settings-v2" ref={generalFieldsRef}>
                    {/* ─── General ─── */}
                    <section className="settings-section">
                        <div className="settings-section-header">
                            <h2 className="settings-section-title">General</h2>
                        </div>
                        <div className="settings-row settings-row-focus">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Emails per page</span>
                                <span className="settings-row-desc">Choose how many emails appear on each page</span>
                            </div>
                            {renderSelect('maximumPageSize', [
                                { label: "10", value: "10" },
                                { label: "15", value: "15" },
                                { label: "20", value: "20" },
                                { label: "25", value: "25" },
                                { label: "30", value: "30" },
                            ], 'settings-select-sm')}
                        </div>
                        <div className="settings-row settings-row-focus">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Mark as read after a delay</span>
                                <span className="settings-row-desc">Automatically mark an email as read after it is opened.</span>
                            </div>
                            {renderSelect('markAsReadDelay', [
                                { label: "Immediately", value: "0" },
                                { label: "After 1 second", value: "1" },
                                { label: "After 3 second", value: "3" },
                                { label: "After 20 second", value: "20" },
                                { label: "Never", value: "-1" },
                            ], 'settings-select-md')}
                        </div>
                        <div className="settings-row settings-row-focus">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Undo send period</span>
                                <span className="settings-row-desc">How long you can cancel an email after sending it. (Seconds)</span>
                            </div>
                            {renderSelect('undoSendPeriod', [
                                { label: "0", value: "0" },
                                { label: "5", value: "5" },
                                { label: "10", value: "10" },
                                { label: "30", value: "30" },
                            ], 'settings-select-sm')}
                        </div>
                        <div className="settings-row">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Enable Conversation View</span>
                                <span className="settings-row-desc">Group related emails and replies into a single conversation thread.</span>
                            </div>
                            {renderToggle('threadView', 'threadView')}
                        </div>
                    </section>

                    {/* ─── Notification ─── */}
                    <section className="settings-section">
                        <div className="settings-section-header">
                            <h2 className="settings-section-title">Notification</h2>
                        </div>
                        <div className="settings-row">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Enable email notification</span>
                                <span className="settings-row-desc">Display notifications for new emails.</span>
                            </div>
                            {renderToggle('notification', 'notification')}
                        </div>
                    </section>

                    {/* ─── Recovery ─── */}
                    <section className="settings-section">
                        <div className="settings-section-header">
                            <h2 className="settings-section-title">Recovery</h2>
                        </div>
                        <div className="settings-row settings-row-focus">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Recovery email</span>
                                <span className="settings-row-desc">Add an email address for account recovery.</span>
                            </div>
                            <div className="input-control settings-input" data-settings-nav-field>                                
                                 <div className="form-group form-row ">
                                    <label className="control-label">Event Location</label>
                                    <div className="input-control">
                                        <Controller
                                           name="recoveryEmail" control={control}
                                    render={({ field }) => (
                                        <input
                                            type="text"
                                            id="recoveryEmail"
                                            className="form-control"
                                            placeholder="enter email"
                                            {...field}
                                        />
                                    )}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ─── Signature ─── */}
                    <section className="settings-section">
                        <div className="settings-section-header">
                            <h2 className="settings-section-title">Signature</h2>
                        </div>
                        <div className="settings-row">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Enable email signature</span>
                            </div>
                            {renderToggle('enableSignature', 'enableSignature')}
                        </div>
                        <div className="settings-row settings-row-block">
                            <div className="settings-signature-toolbar">
                                <div className="search-bar settings-search">
                                    <img src={searchIcon} alt="" width={16} height={16} />
                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="Search"
                                        value={signatureSearch}
                                        onChange={(e) => setSignatureSearch(e.target.value)}
                                    />
                                </div>
                                <button type="button" className="btn-new hover-link settings-add-btn" onClick={handleCreateSignature}>
                                    <InteractiveIcon
                                        defaultIcon={plusIcon}
                                        hoverIcon={plusIconHover}
                                        activeIcon=""
                                        isActive={false}
                                        alt=""
                                        className="interactive-icon hover-image"
                                        renderAs="img"
                                        tooltip=""
                                    />
                                    Add signature
                                </button>
                            </div>
                            <div className="settings-signature-table">
                                <table className="table settings-table">
                                    <thead>
                                        <tr>
                                            <th className="signature-col-no"><div className="settings-th-chip">No.</div></th>
                                            <th className="signature-col-title"><div className="settings-th-chip">Title</div></th>
                                            <th className="signature-col-badge"></th>
                                            <th className="signature-col-action"><div className="settings-th-chip">Action</div></th>
                                        </tr>
                                    </thead>
                                    <tbody id="signatureTableBody">
                                        <SignatureList
                                            signatures={visibleSignatures}
                                            selectedSignatureId={selectedSignature?.id ?? null}
                                            onSelect={handleSelectSignature}
                                            onEdit={handleEdit}
                                            onDelete={handleDelete}
                                            emptyText={normalizedSignatureSearch ? "No matching signatures" : "No signatures found"}
                                        />
                                    </tbody>
                                </table>
                            </div>
                            {signatures.length > 0 && selectedSignature && (
                                <div className="setting-quill settings-signature-editor">
                                    <div className="settings-row-desc mb-2">
                                        Editing: <strong>{selectedSignature.name}</strong>
                                    </div>
                                    <Controller
                                        name="body"
                                        control={control}
                                        render={({ field }) => (
                                            <Suspense fallback={<div className="form-control" style={{ height: '200px' }}>Loading editor...</div>}>
                                                <CkEditorRichText
                                                    id="compose-email-body"
                                                    value={field.value}
                                                    onChange={field.onChange}
                                                    variant="settings"
                                                />
                                            </Suspense>
                                        )}
                                    />
                                </div>
                            )}
                        </div>
                        <div className="settings-row">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Enable email signature on reply/forward use</span>
                            </div>
                            {renderToggle('enableReplyForwardUse', 'enableReplyForwardUse')}
                        </div>
                    </section>

                    {/* ─── Filters ─── */}
                    <section className="settings-section settings-filters-section">
                        <div className="settings-section-header">
                            <h2 className="settings-section-title">Filters</h2>
                        </div>
                        <div className="settings-row settings-row-block">
                            <span className="settings-row-desc">Control what happens when emails match your filters</span>
                            <div className="filter-blocked-sec settings-filters-list">
                                <RulesList
                                    rules={rules}
                                    onEdit={handleEditRule}
                                    onDelete={setupDeleteConfirmation}
                                    onReRequestForward={handleReRequestForward}
                                    reRequestingKey={reRequestingForwardKey}
                                />
                            </div>
                        </div>
                    </section>
                </div>
            </div>
            <div className="settings-footer">
                <SubmitButton className="btn-new btn-new-bg loading-spinner"
                    onClick={handleSubmit(onSubmit, (errors: any) => {
                        console.log('SUBMIT BLOCKED BY ERRORS:', errors);
                    })}
                >
                    Save
                </SubmitButton>
            </div>
        </div>
    )

}

export default SettingsPage;