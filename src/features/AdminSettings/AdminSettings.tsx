import SubmitButton from '@components/ui/form/SubmitButton';
import InteractiveIcon from "@components/ui/InteractiveIcon";
import { showError, showSuccess } from '@components/ui/toast/toastNotification';
import { useAdmin } from '@context/AdminDataContext';
import { zodResolver } from '@hookform/resolvers/zod';
import { pageStyles, usePageStylesheet } from '@hooks/usePageStyleSheet';
import { default as closeIcon, default as closeIconHover } from "@images/close-icon.svg";
import passwordHideIcon from "@images/password-hide-icon-16.svg";
import passwordShowIcon from "@images/password-show-icon-16.svg";
import type { Response } from '@models/Response';
import { adminGetUserStandardHours, adminSaveSettings, getAdminSettings, type StandardHoursConfig } from '@services/adminService/adminService';
import { isDangerousExtension } from './dangerousFileExtensions';
import { SUGGESTED_FILE_EXTENSIONS } from './suggestedFileExtensions';
import UserStandardHoursFields, {
    applyConfiguredStandardHoursDays,
    buildDefaultStandardHoursDays,
    buildStandardHoursPayload,
    DEFAULT_TIME_ZONE,
    validateStandardHours,
    type StandardHoursDayRow,
} from './UserStandardHoursFields';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { adminSettingsSchema, type AdminSettingsFormValues } from './adminSettings.schema';

const AI_RULE_PROMPT_MAX = 2000;

const AdminSettings = () => {
    usePageStylesheet([pageStyles.settingsCss]);
    const navigate = useNavigate();
    const { settingPayLoad, setSettingPayLoad, setAdminBoxTitle, adminBasePath } = useAdmin();
    const {
        control,
        handleSubmit,
        reset,
        setValue,
        getValues,
        formState: { errors },
    } = useForm<AdminSettingsFormValues>({
        resolver: zodResolver(adminSettingsSchema),
        defaultValues: {
            name: "",
            email: "",
            fileSize: 0,
            fileExtensionInput: [],
            send: false,
            receive: false,
            both: false,
            aiFeatures: false,
            status: true,
            password: '',
            confirmPassword: '',
        },
    });

    const fileExtensionInputRef = useRef<HTMLInputElement>(null);
    const fileExtensionComboRef = useRef<HTMLDivElement>(null);
    const [fileExtensions, setFileExtensions] = useState<string[]>([]);
    const fileExtensionsRef = useRef<string[]>([]);
    const [extensionQuery, setExtensionQuery] = useState('');
    const [extensionMenuOpen, setExtensionMenuOpen] = useState(false);
    const skipExtensionBlurRef = useRef(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [aiRulePrompt, setAiRulePrompt] = useState('');
    const [hoursEnabled, setHoursEnabled] = useState(false);
    const [timeZone, setTimeZone] = useState(DEFAULT_TIME_ZONE);
    const [standardDays, setStandardDays] = useState<StandardHoursDayRow[]>(buildDefaultStandardHoursDays);
    const isUserSettings = Boolean(settingPayLoad?.userId && !settingPayLoad.isAdmin);
    const isDefaultSettings = Boolean(settingPayLoad?.isAdmin);

    const syncFileExtensions = (next: string[]) => {
        fileExtensionsRef.current = next;
        setFileExtensions(next);
        setValue('fileExtensionInput', next, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
    };

    const suggestedExtensionOptions = useMemo(() => {
        const selected = new Set(fileExtensions.map((ext) => ext.toLowerCase()));
        const query = extensionQuery.trim().replace(/^\.+/, '').toLowerCase();
        const matches = SUGGESTED_FILE_EXTENSIONS.filter((ext) => {
            if (selected.has(ext)) return false;
            if (!query) return true;
            return ext.includes(query);
        });

        // If the user typed a custom extension not in the list, show it as a selectable option.
        if (
            query
            && !selected.has(query)
            && !matches.some((ext) => ext === query)
            && !isDangerousExtension(query)
        ) {
            return [query, ...matches];
        }

        return matches;
    }, [fileExtensions, extensionQuery]);

    useEffect(() => {
        let isMounted = true;

        const fetchAdminSettings = async () => {
            if (!settingPayLoad) return;

            try {
                const response: Response = await getAdminSettings(settingPayLoad);

                if (isMounted && response.statusCode === 200 && response.data) {
                    // Filter out dangerous extensions from backend data
                    const filteredExtensions = response.data.allowedFileTypes?.filter((ext: string) => !isDangerousExtension(ext)) || [];
                    fileExtensionsRef.current = filteredExtensions;
                    setFileExtensions(filteredExtensions);

                    let standardHours: Partial<StandardHoursConfig> = response.data.standardHours ?? {};
                    let nextZone = typeof response.data.timeZone === 'string' && response.data.timeZone.trim()
                        ? response.data.timeZone
                        : '';

                    if (!response.data.standardHours && settingPayLoad.userId && !settingPayLoad.isAdmin) {
                        try {
                            const hoursResponse = await adminGetUserStandardHours(settingPayLoad.userId);
                            if (!isMounted) return;
                            const hoursPayload = hoursResponse?.data ?? {};
                            const hoursUser = hoursPayload.user ?? {};
                            standardHours = hoursPayload.standardHours ?? hoursUser.standardHours ?? {};
                            if (!nextZone) {
                                nextZone = typeof hoursPayload.timeZone === 'string' && hoursPayload.timeZone.trim()
                                    ? hoursPayload.timeZone
                                    : (typeof hoursUser.timeZone === 'string' ? hoursUser.timeZone : '');
                            }
                        } catch (hoursError) {
                            console.error('Error fetching standard hours:', hoursError);
                        }
                    }

                    if (!nextZone) nextZone = DEFAULT_TIME_ZONE;

                    setHoursEnabled(Boolean(standardHours.enabled));
                    setTimeZone(nextZone);
                    setStandardDays(
                        standardHours.days?.length
                            ? applyConfiguredStandardHoursDays(standardHours.days)
                            : buildDefaultStandardHoursDays(),
                    );
                    setShowPassword(false);
                    setShowConfirmPassword(false);
                    const savedRule = settingPayLoad?.isAdmin && typeof response.data.aiRulePrompt === 'string'
                        ? response.data.aiRulePrompt
                        : '';
                    setAiRulePrompt(savedRule.slice(0, AI_RULE_PROMPT_MAX));

                    reset({
                        name: response.data.userName,
                        email: response.data.email,
                        fileSize: response.data.fileSize,
                        fileExtensionInput: filteredExtensions,
                        send: response.data.sendToOutsideDomain,
                        receive: response.data.receiveFromOutsideDomain,
                        both: response.data.both,
                        aiFeatures: response.data.aiFeatures,
                        status: typeof response.data.status === 'boolean' ? response.data.status : true,
                        password: '',
                        confirmPassword: '',
                    });
                }
            } catch (error) {
                console.error('Error fetching admin settings:', error);
            }
        };

        fetchAdminSettings();
    }, [settingPayLoad, reset]);

    const redirectToDashboard = () => {
        setSettingPayLoad({
            userId: null,
            role: 'admin',
            isAdmin: true,
        });
        setAdminBoxTitle('User Management');
        navigate(`${adminBasePath}/dashboard`);
    }

    const normalizeExtension = (value: string) =>
        value.trim().replace(/^\.+/, '').toLowerCase();

    const addExtension = (raw: string, current: string[] = fileExtensionsRef.current) => {
        const input = normalizeExtension(raw);
        if (!input) return current;

        if (isDangerousExtension(input)) {
            showError(`Dangerous file extension '${input}' is not allowed for security reasons.`);
            return current;
        }

        if (current.some((ext) => ext.toLowerCase() === input)) {
            return current;
        }

        const next = [...current, input];
        syncFileExtensions(next);
        return next;
    };

    const clearExtensionInput = () => {
        setExtensionQuery('');
        if (fileExtensionInputRef.current) {
            fileExtensionInputRef.current.value = '';
        }
    };

    const consumePendingExtension = () => {
        const current = fileExtensionsRef.current;
        const raw = extensionQuery || fileExtensionInputRef.current?.value || '';
        if (!raw.trim()) return current;
        const next = addExtension(raw, current);
        clearExtensionInput();
        return next;
    };

    const selectSuggestedExtension = (extension: string) => {
        skipExtensionBlurRef.current = true;
        addExtension(extension);
        clearExtensionInput();
        setExtensionMenuOpen(false);
        fileExtensionInputRef.current?.focus();
    };

    useEffect(() => {
        if (!extensionMenuOpen) return;

        const handlePointerDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (fileExtensionComboRef.current?.contains(target)) return;
            setExtensionMenuOpen(false);
        };

        document.addEventListener('mousedown', handlePointerDown);
        return () => document.removeEventListener('mousedown', handlePointerDown);
    }, [extensionMenuOpen]);

    const onSubmit = async (data: any) => {
        const userId = settingPayLoad?.isAdmin ? null : settingPayLoad?.userId || null;
        const allowedFileTypes = consumePendingExtension();

        // Validate file extensions for dangerous types before submission
        const dangerousExtensions = allowedFileTypes.filter((ext: string) => isDangerousExtension(ext)) || [];
        if (dangerousExtensions.length > 0) {
            showError(`Cannot save settings. Dangerous file extensions found: ${dangerousExtensions.join(', ')}. Please remove them and try again.`);
            return;
        }

        const password = typeof data.password === 'string' ? data.password.trim() : '';
        const hoursError = validateStandardHours(hoursEnabled, timeZone, standardDays);
        if (hoursError) {
            showError(hoursError);
            return;
        }

        let payload = {
            fileSize: data.fileSize,
            allowedFileTypes,
            sendToOutsideDomain: data.send,
            receiveFromOutsideDomain: data.receive,
            both: data.both,
            aiFeatures: data.aiFeatures,
            isAdmin: settingPayLoad?.isAdmin ?? false,
            userId: userId,
            status: data.status,
            timeZone,
            standardHours: buildStandardHoursPayload(hoursEnabled, standardDays),
            ...(isUserSettings && password ? { password } : {}),
            ...(isDefaultSettings ? { aiRulePrompt: aiRulePrompt.trim().slice(0, AI_RULE_PROMPT_MAX) } : {}),
        }
        const response = await adminSaveSettings(payload);
        if (response.statusCode === 200) {
            showSuccess("Settings saved successfullly");
            // Editing a user — return to the users table after save
            if (!settingPayLoad?.isAdmin && settingPayLoad?.userId) {
                redirectToDashboard();
            }
        }
        else {
            const message = response?.data?.message || response?.message;
            showError(typeof message === 'string' && message.trim() ? message : "Error while save settings");
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            consumePendingExtension();
            setExtensionMenuOpen(true);
            return;
        }
        if (e.key === 'Escape') {
            setExtensionMenuOpen(false);
            return;
        }
        if (e.key === 'ArrowDown') {
            setExtensionMenuOpen(true);
        }
    };

    const removeExtension = (extensionToRemove: string) => {
        const next = fileExtensionsRef.current.filter(ext => ext !== extensionToRemove);
        syncFileExtensions(next);
    };

    const handleSendToggle = (checked: boolean, onChange: (value: boolean) => void) => {
        onChange(checked);
        setValue('both', checked && getValues('receive'), { shouldDirty: true });
    };

    const handleReceiveToggle = (checked: boolean, onChange: (value: boolean) => void) => {
        onChange(checked);
        setValue('both', checked && getValues('send'), { shouldDirty: true });
    };

    const handleBothToggle = (checked: boolean, onChange: (value: boolean) => void) => {
        onChange(checked);
        setValue('send', checked, { shouldDirty: true });
        setValue('receive', checked, { shouldDirty: true });
    };

    const updateStandardDay = (day: number, patch: Partial<StandardHoursDayRow>) => {
        setStandardDays((current) => current.map((row) => (row.day === day ? { ...row, ...patch } : row)));
    };

    return (
        <div className="admin-setting-box" id="adminSettingBox">
            <div className="admin-setting-box__scroll admin-setting-box__scroll--settings p-0 settings-container setting-main-section-left">
                <div className="settings-v2">
                    {/* ─── General ─── */}
                    <section className="settings-section">
                        <div className="settings-section-header">
                            <h2 className="settings-section-title">General</h2>
                        </div>
                        <div className={`settings-row ${settingPayLoad?.isAdmin ? 'd-none' : ''}`}>
                            <div className="settings-row-text">
                                <label className="settings-row-title" htmlFor="name">Name</label>
                                <span className="settings-row-desc">Name of the user these settings belong to.</span>
                            </div>
                            <div className="settings-input">
                                <div className="form-group form-row m-0">
                                    <div className="input-control">
                                <Controller
                                    disabled
                                    name="name"
                                    control={control}
                                    render={({ field }) => (
                                        <input
                                            type="text"
                                            className="form-control"
                                            id="name"
                                            placeholder="Add Name"
                                            {...field}
                                        />
                                    )}
                                />
                                </div>
                                </div>
                            </div>
                        </div>
                        <div className={`settings-row ${settingPayLoad?.isAdmin ? 'd-none' : ''}`}>
                            <div className="settings-row-text">
                                <label className="settings-row-title" htmlFor="email">Email</label>
                                <span className="settings-row-desc">Email address of the user.</span>
                            </div>
                            <div className="settings-input">
                                
                                <div className="form-group form-row m-0">
                                    <div className="input-control">
                                <Controller
                                    disabled
                                    name="email"
                                    control={control}
                                    render={({ field }) => (
                                        <input
                                            type="text"
                                            className="form-control"
                                            id="email"
                                            placeholder="Add Email"
                                            {...field}
                                        />
                                    )}
                                />
                                </div>
                                </div>
                            </div>
                        </div>
                        <div className="settings-row settings-row-focus">
                            <div className="settings-row-text">
                                <label className="settings-row-title" htmlFor="file-size">File size (in MB)</label>
                                <span className="settings-row-desc">Maximum size allowed for each attachment.</span>
                            </div>
                            <div className="input-control settings-input" data-settings-nav-field>
                                

                                 <div className="form-group form-row m-0">                                    
                                    <div className="input-control">
                                        <Controller
                                    name="fileSize"
                                    control={control}
                                    render={({ field: { onChange, value, ...field } }) => (
                                        <input
                                            type="number"
                                            className="form-control"
                                            id="file-size"
                                            placeholder="Add File size (MB)"
                                            value={value || ''}
                                            onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
                                            {...field}
                                        />
                                    )}
                                />
                                    </div>
                                </div>
                                {errors.fileSize &&
                                    <span className="invalid-feedback" style={{ display: 'block' }}>
                                        {errors.fileSize.message}
                                    </span>
                                }
                            </div>
                        </div>
                        <div className="settings-row settings-row-block settings-row-focus">
                            <div className="settings-row-text">
                                <label className="settings-row-title" htmlFor="fileExtensionInput">Allowed file extensions</label>
                                <span className="settings-row-desc">Only attachments with these extensions can be sent.</span>
                            </div>
                            <div className="input-control admin-settings-block-control mt-2" data-settings-nav-field>
                                <div className="admin-file-extension-combo" ref={fileExtensionComboRef}>
                                    <div className="form-group form-row ">
                                        <div className="input-control">
                                    <input                          
                                        type="text"
                                        className="form-control"
                                        id="fileExtensionInput"
                                        placeholder="Add extensions (e.g., doc, pdf)..."
                                        ref={fileExtensionInputRef}
                                        value={extensionQuery}
                                        autoComplete="off"
                                        onChange={(event) => {
                                            setExtensionQuery(event.target.value);
                                            setExtensionMenuOpen(true);
                                        }}
                                        onFocus={() => setExtensionMenuOpen(true)}
                                        onClick={() => setExtensionMenuOpen(true)}
                                        onKeyDown={handleKeyDown}
                                        onBlur={() => {
                                            if (skipExtensionBlurRef.current) {
                                                skipExtensionBlurRef.current = false;
                                                return;
                                            }
                                            consumePendingExtension();
                                            setExtensionMenuOpen(false);
                                        }}
                                    />
                                    </div>
                                    </div>
                                    {extensionMenuOpen && (
                                        <div
                                            className="admin-file-extension-combo__menu"
                                            role="listbox"
                                            aria-label="Suggested file extensions"
                                            onMouseDown={(event) => {
                                                event.preventDefault();
                                                skipExtensionBlurRef.current = true;
                                            }}
                                        >
                                            {suggestedExtensionOptions.length > 0 ? (
                                                <ul className="admin-file-extension-combo__list">
                                                    {suggestedExtensionOptions.map((extension) => {
                                                        // const query = extensionQuery.trim().replace(/^\.+/, '').toLowerCase();

                                                        return (
                                                            <li key={extension}>
                                                                <button
                                                                    type="button"         
                                                                    className="admin-file-extension-combo__option"
                                                                    role="option"
                                                                    onClick={() => selectSuggestedExtension(extension)}
                                                                >
                                                                    .{extension}
                                                                </button>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            ) : (
                                                <p className="admin-file-extension-combo__empty">
                                                    {extensionQuery.trim()
                                                        ? (isDangerousExtension(extensionQuery.trim().replace(/^\.+/, '').toLowerCase())
                                                            ? 'This extension is not allowed for security reasons.'
                                                            : 'This extension is already added.')
                                                        : 'All suggested extensions are already added.'}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="tags-input-container mt-2 d-flex flex-wrap gap-2">
                                {fileExtensions.map((extension) => (
                                    <span key={extension} className="input-tag d-flex align-items-center">
                                        <div className="file-icon-sprite">.{extension}</div>
                                        <button
                                            type="button"
                                            className="ms-2 hover-link btn p-0 bg-transparent border-0"
                                            onClick={() => removeExtension(extension)}
                                        >
                                            <InteractiveIcon
                                                defaultIcon={closeIcon}
                                                hoverIcon={closeIconHover}
                                                activeIcon=""
                                                isActive={false}
                                                alt="Remove"
                                                className="interactive-icon hover-image"
                                                renderAs="img"
                                                tooltip="Remove"
                                            />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* ─── Permissions ─── */}
                    <section className="settings-section">
                        <div className="settings-section-header">
                            <h2 className="settings-section-title">Permissions</h2>
                        </div>
                        <div className="settings-row">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Send to outside domains</span>
                                <span className="settings-row-desc">Allow sending emails to addresses outside your organization.</span>
                            </div>
                            <div className="square-switch">
                                <Controller
                                    name="send"
                                    control={control}
                                    render={({ field }) => (
                                        <input
                                            type="checkbox"
                                            checked={field.value}
                                            onChange={(e) => handleSendToggle(e.target.checked, field.onChange)}
                                            ref={field.ref}
                                            name={field.name}
                                            id="send"
                                        />
                                    )}
                                />
                                <label htmlFor="send" className="switch-label">Toggle</label>
                            </div>
                        </div>
                        <div className="settings-row">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Receive from outside domains</span>
                                <span className="settings-row-desc">Allow receiving emails from addresses outside your organization.</span>
                            </div>
                            <div className="square-switch">
                                <Controller
                                    name="receive"
                                    control={control}
                                    render={({ field }) => (
                                        <input
                                            type="checkbox"
                                            checked={field.value}
                                            onChange={(e) => handleReceiveToggle(e.target.checked, field.onChange)}
                                            ref={field.ref}
                                            name={field.name}
                                            id="receive"
                                        />
                                    )}
                                />
                                <label htmlFor="receive" className="switch-label">Toggle</label>
                            </div>
                        </div>
                        <div className="settings-row">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Both</span>
                                <span className="settings-row-desc">Turn sending and receiving for outside domains on or off together.</span>
                            </div>
                            <div className="square-switch">
                                <Controller
                                    name="both"
                                    control={control}
                                    render={({ field }) => (
                                        <input
                                            type="checkbox"
                                            checked={field.value}
                                            onChange={(e) => handleBothToggle(e.target.checked, field.onChange)}
                                            ref={field.ref}
                                            name={field.name}
                                            id="both"
                                        />
                                    )}
                                />
                                <label htmlFor="both" className="switch-label">Toggle</label>
                            </div>
                        </div>
                        <div className="settings-row ">
                            <div className="settings-row-text">
                                <span className="settings-row-title">Enable AI-powered features</span>
                                <span className="settings-row-desc">Turn AI-powered features on or off.</span>
                            </div>
                            <div className="square-switch">
                                <Controller
                                    name="aiFeatures"
                                    control={control}
                                    render={({ field }) => (
                                        <input
                                            type="checkbox"
                                            checked={field.value}
                                            onChange={(e) => field.onChange(e.target.checked)}
                                            ref={field.ref}
                                            name={field.name}
                                            id="aiFeatures"
                                        />
                                    )}
                                />
                                <label htmlFor="aiFeatures" className="switch-label">Toggle</label>
                            </div>
                        </div>
                        <div className={`settings-row ${settingPayLoad?.isAdmin ? 'd-none' : ''}`}>
                            <div className="settings-row-text">
                                <span className="settings-row-title">Status (Active/Inactive)</span>
                                <span className="settings-row-desc">Set whether this account is active.</span>
                            </div>
                            <div className="square-switch">
                                <Controller
                                    name="status"
                                    control={control}
                                    render={({ field }) => (
                                        <input
                                            type="checkbox"
                                            checked={field.value}
                                            onChange={(e) => field.onChange(e.target.checked)}
                                            ref={field.ref}
                                            name={field.name}
                                            id="status"
                                        />
                                    )}
                                />
                                <label htmlFor="status" className="switch-label">Toggle</label>
                            </div>
                        </div>
                    </section>

                    {/* {isDefaultSettings && (
                        <section className="settings-section">
                            <div className="settings-section-header">
                                <h2 className="settings-section-title">Default rule</h2>
                            </div>
                            <div className="settings-row settings-row-block">
                                <div className="settings-row-text">
                                    <label className="settings-row-title" htmlFor="ai-rule-prompt">Rule</label>
                                    <span className="settings-row-desc" id="ai-rule-prompt-hint">
                                        One rule for everyone. Apply it to a group from Rule Violations. Clear this field and save to remove the rule.
                                    </span>
                                </div>
                                <div className="input-control admin-settings-block-control">
                                    <textarea
                                        id="ai-rule-prompt"
                                        className="form-control admin-ai-rule-prompt"
                                        rows={4}
                                        maxLength={AI_RULE_PROMPT_MAX}
                                        placeholder="Example: Do not send customer account numbers or passwords."
                                        aria-describedby="ai-rule-prompt-hint ai-rule-prompt-count"
                                        value={aiRulePrompt}
                                        onChange={(event) => setAiRulePrompt(event.target.value.slice(0, AI_RULE_PROMPT_MAX))}
                                    />
                                    <span className="admin-ai-rule-count" id="ai-rule-prompt-count">
                                        {aiRulePrompt.length}/{AI_RULE_PROMPT_MAX}
                                    </span>
                                </div>
                            </div>
                        </section>
                    )} */}

                    {isUserSettings && (
                        <section className="settings-section">
                            <div className="settings-section-header">
                                <h2 className="settings-section-title">Change password</h2>
                            </div>
                            <div className="settings-row settings-row-focus">
                                <div className="settings-row-text">
                                    <label className="settings-row-title" htmlFor="new-password">New password</label>
                                    <span className="settings-row-desc">Leave both fields blank to keep the current password.</span>
                                </div>
                                <div className="input-control settings-input" data-settings-nav-field>
                                    <div className="form-group form-row m-0">
                                        <div className="input-control">
                                            <div className="input-icon-add">
                                                <Controller
                                                    name="password"
                                                    control={control}
                                                    render={({ field }) => (
                                                        <input
                                                            {...field}
                                                            type={showPassword ? 'text' : 'password'}
                                                            className="form-control"
                                                            id="new-password"
                                                            placeholder="New password"
                                                            autoComplete="new-password"
                                                        />
                                                    )}
                                                />
                                                <img
                                                    src={showPassword ? passwordShowIcon : passwordHideIcon}
                                                    alt={showPassword ? 'Hide password' : 'Show password'}
                                                    className="input-icon-3"
                                                    onClick={() => setShowPassword((current) => !current)}
                                                    style={{ cursor: 'pointer' }}
                                                />
                                            </div>
                                            {errors.password && (
                                                <span className="invalid-feedback" style={{ display: 'block' }}>
                                                    {errors.password.message}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="settings-row settings-row-focus">
                                <div className="settings-row-text">
                                    <label className="settings-row-title" htmlFor="confirm-password">Confirm password</label>
                                    <span className="settings-row-desc">Re-enter the new password to confirm it.</span>
                                </div>
                                <div className="input-control settings-input" data-settings-nav-field>
                                    <div className="form-group form-row m-0">
                                        <div className="input-control">
                                            <div className="input-icon-add">
                                                <Controller
                                                    name="confirmPassword"
                                                    control={control}
                                                    render={({ field }) => (
                                                        <input
                                                            {...field}
                                                            type={showConfirmPassword ? 'text' : 'password'}
                                                            className="form-control"
                                                            id="confirm-password"
                                                            placeholder="Confirm password"
                                                            autoComplete="new-password"
                                                        />
                                                    )}
                                                />
                                                <img
                                                    src={showConfirmPassword ? passwordShowIcon : passwordHideIcon}
                                                    alt={showConfirmPassword ? 'Hide password' : 'Show password'}
                                                    className="input-icon-3"
                                                    onClick={() => setShowConfirmPassword((current) => !current)}
                                                    style={{ cursor: 'pointer' }}
                                                />
                                            </div>
                                            {errors.confirmPassword && (
                                                <span className="invalid-feedback" style={{ display: 'block' }}>
                                                    {errors.confirmPassword.message}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* ─── Standard hours ─── */}
                    <section className="settings-section">
                        <div className="settings-section-header">
                            <h2 className="settings-section-title">Standard hours</h2>
                        </div>
                        <UserStandardHoursFields
                            enabled={hoursEnabled}
                            timeZone={timeZone}
                            days={standardDays}
                            onEnabledChange={setHoursEnabled}
                            onTimeZoneChange={setTimeZone}
                            onDayChange={updateStandardDay}
                            hint={
                                isUserSettings
                                    ? 'Emails outside these hours appear in Out of Hours Emails for this user.'
                                    : 'Default hours for users. Emails outside these hours appear in Out of Hours Emails.'
                            }
                        />
                    </section>
                </div>
            </div>
            <div className="settings-footer d-flex gap-2">
                <SubmitButton
                    className="btn-new btn-new-bg mb-0 send-btn d-flex align-items-center loading-spinner"            
                    onClick={handleSubmit(onSubmit, (errors: any) => {
                        console.log('SUBMIT BLOCKED BY ERRORS:', errors);
                        showError("Please fix the validation errors before submitting");
                    })}
                > Save
                </SubmitButton>
                <button className="btn-new mb-0" type="button" onClick={redirectToDashboard}>
                    Cancel
                </button>
            </div>
        </div>
    )
}

export default AdminSettings;