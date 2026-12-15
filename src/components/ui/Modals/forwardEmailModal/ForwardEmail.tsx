import { Controller, useForm, useWatch } from 'react-hook-form';
import InteractiveIcon from "../../InteractiveIcon";
import arrowPointingOutIcon from "@images/arrows-pointing-out-icon.svg";
import arrowPointingOutIconHover from "@images/arrows-pointing-out-icon-hover.svg";
import closeIcon from "@images/close-icon.svg";
import closeIconHover from "@images/close-icon-hover.svg";
import Select2Wrapper from '@components/ui/form/Select2Wrapper';
import { useAuth } from '@context/AuthContext';
import { useContacts } from '@context/ContactsContext';
import { forwardEmailSchema, type forwardEmailFormValues } from './forwardEmail.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import BaseModal from '@components/ui/BaseModal';
import { useMailUI } from '@context/MailUIContext';
import GuestTag from '@components/ui/calendar/GuestTag';
import { copyEmailToClipBoard } from "@utils/generalUtil";
import { parseEmailAddress } from "@utils/emailUtil";
import {
    formatForwardStatusLabel,
    type ForwardRecipientEntry,
} from '@utils/ruleForwardUtil';
import { useEffect, useMemo, useState } from "react";
import SimpleBar from "simplebar-react";

interface ForwardEmailProps {
    modalId: string,
    zIndex: number;
    initialForwardEmailList?: string[];
    initialForwardEntries?: ForwardRecipientEntry[];
    onConfirm: (data: forwardEmailFormValues) => Promise<void> | void;
    onReRequestForward?: (email: string) => Promise<boolean> | boolean;
}

function ForwardEmail({
    modalId,
    zIndex,
    initialForwardEmailList,
    initialForwardEntries,
    onConfirm,
    onReRequestForward,
}: ForwardEmailProps) {

    const { closeModal } = useMailUI();
    const { isOrgWorkspace } = useAuth();
    const [entriesState, setEntriesState] = useState<ForwardRecipientEntry[]>(initialForwardEntries || []);
    const [reRequestingEmail, setReRequestingEmail] = useState<string | null>(null);

    useEffect(() => {
        setEntriesState(initialForwardEntries || []);
    }, [initialForwardEntries]);

    const statusByEmail = useMemo(() => {
        const map = new Map<string, ForwardRecipientEntry>();
        for (const entry of entriesState) {
            if (entry?.email) {
                map.set(entry.email.trim().toLowerCase(), entry);
            }
        }
        return map;
    }, [entriesState]);

    const normalizedEmails = (initialForwardEmailList || [])
        .map((item) => parseEmailAddress(String(item)).email || String(item).trim())
        .filter((email) => email.includes('@'));

    const {
        control,
        handleSubmit,
        reset,
    } = useForm<forwardEmailFormValues>({
        resolver: zodResolver(forwardEmailSchema),
        mode: "onSubmit",
        defaultValues: {
            forwardToEmailList: normalizedEmails,
        },
    });

    const formValues = useWatch({ control });

    useEffect(() => {
        reset({ forwardToEmailList: normalizedEmails });
    }, [normalizedEmails.join(','), reset]);

    const onSubmit = async (data: forwardEmailFormValues) => {
        await onConfirm(data);
        onClose();
    }

    const onClose = () => {
        reset({ forwardToEmailList: [] });
        closeModal(modalId);
    }

    const { contacts, searchContacts, fetchContacts, resetContactSuggestions, loadMoreContacts, hasMoreContacts, isLoadingContacts, isLoadingMoreContacts } = useContacts();

    return (
        <BaseModal
            isOpen={true}
            onClose={onClose}
            zIndex={zIndex}
            className=""
            closeOnBackdrop={true}
            closeOnEsc={true}
            draggable={true}
            showBackdrop={true}
            backdropClassName="modal-backdrop-transparent"
            dragHandleSelector=".drag-handle"
            width="min(100vw, 498px)"
        >
            <div className="forward-it-modal modal-center-draggable">
                <div className="modal-dialog modal-dialog-centered ">                 
                    <div className="modal-content">
                        <div className="modal-header drag-handle">
                            <button className="expand-btn btn hover-link icon-hover-effect drag-handle-btn">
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
                            <h1 className="modal-title modal-title-center" id="addForwardEmailAddressModalLabel">Forward it</h1>
                            <button type="button" className="btn-close hover-link btn icon-hover-effect" onClick={onClose}>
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
                        <SimpleBar
                        className="forward-it-modal-simple-scroll-bar-body"
                        autoHide={true}
                    >
                        <div className="modal-body p-0">
                            <div className="form-group form-row select2-profile mb-2">
                                <label className="control-label">Enter email</label>
                                <div className="input-control">
                                    <Controller
                                        name="forwardToEmailList"
                                        control={control}
                                        render={({ field }) => (
                                            <Select2Wrapper
                                                value={field.value || []}
                                                onChange={field.onChange}
                                                options={contacts}
                                                onInputChange={searchContacts}
                                                onOpen={fetchContacts}
                                                onClose={resetContactSuggestions}
                                                onLoadMore={loadMoreContacts}
                                                hasMore={hasMoreContacts}
                                                isLoading={isLoadingContacts}
                                                isLoadingMore={isLoadingMoreContacts}
                                                showSuggestionBadge={true}
                                                placeholder="Select or type to add"
                                                isMulti={true}
                                                isModal={true}
                                                isEmail={true}
                                            />
                                        )}
                                    />
                                </div>
                            </div>
                            {isOrgWorkspace && (
                                <p className="rule-forward-modal-note">
                                    Forwarding addresses require admin approval. Incoming mail forwards only to approved addresses.
                                </p>
                            )}
                            <div className="form-group  mb-0 mail-tag-add-to-bottom">
                                <div className="">
                                    <div className="d-block selected-tags-addmail">
                                        <div className="tag-addmail-box-main-t forward-emailList" id="eventInfoGuestList">
                                            {formValues?.forwardToEmailList?.length
                                                ? formValues.forwardToEmailList.map((email, index) => {
                                                    const parsedEmail = parseEmailAddress(email);
                                                    if (!isOrgWorkspace) {
                                                        return (
                                                            <GuestTag
                                                                key={`${email}-${index}`}
                                                                guest={{
                                                                    email: parsedEmail.email,
                                                                    name: parsedEmail.name,
                                                                }}
                                                                mode="view"
                                                                onCopy={() => copyEmailToClipBoard(parsedEmail.email)}
                                                            />
                                                        );
                                                    }
                                                    const lookupEmail = (parsedEmail.email || email).trim().toLowerCase();
                                                    const existingEntry = statusByEmail.get(lookupEmail);
                                                    const status = existingEntry?.status || 'pending';
                                                    return (
                                                        <div key={`${email}-${index}`} className="rule-forward-modal-tag-row">
                                                            <GuestTag
                                                                guest={{
                                                                    email: parsedEmail.email,
                                                                    name: parsedEmail.name,
                                                                }}
                                                                mode="view"
                                                                onCopy={() => copyEmailToClipBoard(parsedEmail.email)}
                                                            />
                                                            <span
                                                                className={`rule-forward-status-badge rule-forward-status-badge--${status}`}
                                                                title={
                                                                    status === 'rejected' && existingEntry?.rejectionReason
                                                                        ? `Rejected: ${existingEntry.rejectionReason}`
                                                                        : undefined
                                                                }
                                                            >
                                                                {formatForwardStatusLabel(status)}
                                                            </span>
                                                            {status === 'rejected' && existingEntry && onReRequestForward && (
                                                                <button
                                                                    type="button"
                                                                    className="rule-forward-rerequest-btn"
                                                                    disabled={reRequestingEmail === lookupEmail}
                                                                    onClick={async (e) => {
                                                                        e.preventDefault();
                                                                        e.stopPropagation();
                                                                        setReRequestingEmail(lookupEmail);
                                                                        try {
                                                                            const ok = await onReRequestForward(lookupEmail);
                                                                            if (ok !== false) {
                                                                                setEntriesState((prev) =>
                                                                                    prev.map((item) =>
                                                                                        item.email.trim().toLowerCase() === lookupEmail
                                                                                            ? { ...item, status: 'pending', rejectionReason: '' }
                                                                                            : item
                                                                                    )
                                                                                );
                                                                            }
                                                                        } finally {
                                                                            setReRequestingEmail(null);
                                                                        }
                                                                    }}
                                                                >
                                                                    {reRequestingEmail === lookupEmail ? 'Requesting...' : 'Re-request'}
                                                                </button>
                                                            )}
                                                        </div>
                                                    );
                                                })
                                                : <p className="m-0">No Guests</p>
                                            }
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </SimpleBar>
                        <div className="compose-btn-box d-flex align-items-center justify-content-between pt-2" style={{ bottom: 'unset' }}>
                            <button type="button" className="btn-new" onClick={onClose}>Cancel</button>
                            <button className="btn-new btn-new-bg"
                                onClick={handleSubmit(onSubmit)}
                            >Save</button>
                        </div>
                    </div>
                </div>
            </div>
        </BaseModal>
    )
}

export default ForwardEmail;