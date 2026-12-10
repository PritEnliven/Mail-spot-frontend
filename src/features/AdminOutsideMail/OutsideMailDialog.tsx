// import BaseModal from '@components/ui/BaseModal';
// import EmailBody from '@components/ui/email/EmailBody';
// import InteractiveIcon from '@components/ui/InteractiveIcon';
// import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
// import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
// import closeIcon from '@images/close-icon.svg';
// import closeIconHover from '@images/close-icon-hover.svg';
// import { adminGetOutsideMailEmail } from '@services/adminService/adminService';
// import { useEffect, useState } from 'react';

// export interface OutsideMailParty {
//     name: string;
//     email: string;
// }

// export interface OutsideMailAttachment {
//     id: string;
//     filename: string;
//     contentType: string;
//     size: number;
//     cid: string | null;
//     contentDisposition: string | null;
//     downloadUrl?: string;
// }

// export interface OutsideMailUserSummary {
//     id: string;
//     name: string;
//     email: string;
//     domain: string;
//     initial: string;
//     status: 'active' | 'inactive';
// }

// export interface OutsideMailPreview {
//     id: string;
//     type: 'sent' | 'received' | '';
//     direction: 'sent' | 'received' | '';
//     from: string;
//     to: string;
//     cc: string;
//     bcc: string;
//     fromList: OutsideMailParty[];
//     toList: OutsideMailParty[];
//     ccList: OutsideMailParty[];
//     bccList: OutsideMailParty[];
//     subject: string;
//     outsideDomain: string;
//     outsideDomains: string[];
//     outsideAddresses: string[];
//     date: string | null;
//     sentByUser: boolean;
//     body: string;
//     bodyText: string;
//     hasBody: boolean;
//     messageId: string;
//     attachments: OutsideMailAttachment[];
//     user: OutsideMailUserSummary | null;
//     reason: string;
// }

// interface OutsideMailDialogProps {
//     userId?: string;
//     email: OutsideMailPreview;
//     onClose: () => void;
// }

// const textValue = (value: unknown): string => (typeof value === 'string' ? value : '');

// const looksLikeHtml = (value: string): boolean => /<\/?[a-z][\s\S]*>/i.test(value);

// export const formatMailDate = (value: string | null, style: 'medium' | 'full' = 'full'): string => {
//     if (!value) return '—';
//     const date = new Date(value);
//     if (Number.isNaN(date.getTime())) return '—';
//     return new Intl.DateTimeFormat(undefined, {
//         dateStyle: style === 'full' ? 'full' : 'medium',
//         timeStyle: 'short',
//     }).format(date);
// };

// export const formatBytes = (bytes: number): string => {
//     if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
//     const units = ['B', 'KB', 'MB', 'GB'];
//     let size = bytes;
//     let unit = 0;
//     while (size >= 1024 && unit < units.length - 1) {
//         size /= 1024;
//         unit += 1;
//     }
//     const digits = unit === 0 ? 0 : size >= 10 ? 0 : 2;
//     return `${size.toFixed(digits)} ${units[unit]}`;
// };

// export const prettyDomain = (host: string): string => {
//     const raw = String(host || '').trim().toLowerCase();
//     if (!raw) return '';
//     const known: Record<string, string> = {
//         'gmail.com': 'Gmail',
//         'googlemail.com': 'Gmail',
//         'yahoo.com': 'Yahoo',
//         'yahoo.co.in': 'Yahoo',
//         'outlook.com': 'Outlook',
//         'hotmail.com': 'Hotmail',
//         'live.com': 'Live',
//         'icloud.com': 'iCloud',
//         'me.com': 'iCloud',
//         'proton.me': 'Proton',
//         'protonmail.com': 'Proton',
//         'aol.com': 'AOL',
//         'zoho.com': 'Zoho',
//     };
//     if (known[raw]) return known[raw];
//     const base = raw.replace(/^www\./, '');
//     const label = base.split('.')[0] || base;
//     return label.charAt(0).toUpperCase() + label.slice(1);
// };

// const partyList = (raw: unknown): OutsideMailParty[] => {
//     if (!Array.isArray(raw)) return [];
//     return raw
//         .map((item) => {
//             if (!item || typeof item !== 'object') return null;
//             const email = textValue((item as any).email || (item as any).address).trim();
//             if (!email) return null;
//             const name = textValue((item as any).name).trim();
//             return {
//                 name: name && name.toLowerCase() !== email.toLowerCase() ? name : '',
//                 email,
//             };
//         })
//         .filter((item): item is OutsideMailParty => item !== null);
// };

// const attachmentList = (raw: unknown): OutsideMailAttachment[] => {
//     if (!Array.isArray(raw)) return [];
//     const result: OutsideMailAttachment[] = [];
//     raw.forEach((item, index) => {
//         if (!item || typeof item !== 'object') return;
//         const filename = textValue((item as any).filename || (item as any).customFileName);
//         const contentType = textValue((item as any).contentType);
//         if (!filename && !contentType) return;
//         const downloadUrl = textValue((item as any).downloadUrl) || undefined;
//         result.push({
//             id: textValue((item as any).id) || `idx:${index}`,
//             filename: filename || `attachment-${index + 1}`,
//             contentType,
//             size: Number((item as any).size) || 0,
//             cid: typeof (item as any).cid === 'string' ? (item as any).cid : null,
//             contentDisposition: typeof (item as any).contentDisposition === 'string'
//                 ? (item as any).contentDisposition
//                 : null,
//             ...(downloadUrl !== undefined && { downloadUrl }),
//         });
//     });
//     return result;
// };

// const userSummary = (raw: any): OutsideMailUserSummary | null => {
//     const id = typeof raw?.id === 'string' ? raw.id.trim() : (raw?._id != null ? String(raw._id) : '');
//     if (!id) return null;
//     const name = textValue(raw?.name || raw?.username).trim();
//     const email = textValue(raw?.email).trim();
//     const initialSource = textValue(raw?.initial).trim();
//     return {
//         id,
//         name: name || email || 'User',
//         email,
//         domain: textValue(raw?.domain || raw?.service).trim(),
//         initial: (initialSource || name || email || 'U').charAt(0).toUpperCase(),
//         status: raw?.status === 'inactive' ? 'inactive' : 'active',
//     };
// };

// const directionValue = (raw: any): 'sent' | 'received' | '' => {
//     for (const candidate of [raw?.direction, raw?.type]) {
//         const value = String(candidate || '').trim().toLowerCase();
//         if (value === 'sent' || value === 'outbound') return 'sent';
//         if (value === 'received' || value === 'inbound') return 'received';
//     }
//     return '';
// };

// export const normalizeOutsideMail = (raw: any, index = 0): OutsideMailPreview => {
//     const fromList = partyList(raw?.fromList);
//     const toList = partyList(raw?.toList);
//     const ccList = partyList(raw?.ccList);
//     const bccList = partyList(raw?.bccList);
//     const outsideDomains = Array.isArray(raw?.outsideDomains)
//         ? raw.outsideDomains.filter((item: unknown): item is string => typeof item === 'string' && item.trim() !== '')
//         : (typeof raw?.outsideDomain === 'string' && raw.outsideDomain
//             ? raw.outsideDomain.split(',').map((item: string) => item.trim()).filter(Boolean)
//             : []);
//     const outsideAddresses = Array.isArray(raw?.outsideAddresses)
//         ? raw.outsideAddresses.filter((item: unknown): item is string => typeof item === 'string' && item.trim() !== '')
//         : [];
//     const direction = directionValue(raw);
//     const body = textValue(raw?.body ?? raw?.html ?? raw?.bodyHtml ?? raw?.htmlBody);
//     const bodyText = textValue(raw?.bodyText ?? raw?.text ?? raw?.textBody ?? raw?.plainText);

//     return {
//         id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id : `outside-mail-${index}`,
//         type: direction,
//         direction,
//         from: textValue(raw?.from),
//         to: textValue(raw?.to),
//         cc: textValue(raw?.cc),
//         bcc: textValue(raw?.bcc),
//         fromList,
//         toList,
//         ccList,
//         bccList,
//         subject: textValue(raw?.subject),
//         outsideDomain: outsideDomains.join(', ') || textValue(raw?.outsideDomain),
//         outsideDomains,
//         outsideAddresses,
//         date: typeof raw?.date === 'string' && raw.date ? raw.date : null,
//         sentByUser: Boolean(raw?.sentByUser),
//         body,
//         bodyText,
//         hasBody: Boolean(raw?.hasBody ?? (body.trim() || bodyText.trim())),
//         messageId: textValue(raw?.messageId),
//         attachments: attachmentList(raw?.attachments),
//         user: userSummary(raw?.user),
//         reason: textValue(raw?.reason),
//     };
// };

// export const mergeOutsideMailDetail = (
//     current: OutsideMailPreview,
//     detail: Partial<OutsideMailPreview>,
// ): OutsideMailPreview => ({
//     ...current,
//     ...detail,
//     from: detail.from || current.from,
//     to: detail.to || current.to,
//     cc: detail.cc || current.cc,
//     bcc: detail.bcc || current.bcc,
//     fromList: detail.fromList?.length ? detail.fromList : current.fromList,
//     toList: detail.toList?.length ? detail.toList : current.toList,
//     ccList: detail.ccList?.length ? detail.ccList : current.ccList,
//     bccList: detail.bccList?.length ? detail.bccList : current.bccList,
//     subject: detail.subject || current.subject,
//     outsideDomain: detail.outsideDomain || current.outsideDomain,
//     outsideDomains: detail.outsideDomains?.length ? detail.outsideDomains : current.outsideDomains,
//     outsideAddresses: detail.outsideAddresses?.length ? detail.outsideAddresses : current.outsideAddresses,
//     date: detail.date || current.date,
//     body: detail.body || current.body,
//     bodyText: detail.bodyText || current.bodyText,
//     hasBody: detail.hasBody ?? (Boolean(detail.body || detail.bodyText) || current.hasBody),
//     messageId: detail.messageId || current.messageId,
//     attachments: detail.attachments?.length ? detail.attachments : current.attachments,
//     type: detail.type || current.type,
//     direction: detail.direction || current.direction,
//     user: detail.user || current.user,
//     reason: detail.reason || current.reason,
// });

// const readDetail = (response: any): Partial<OutsideMailPreview> | null => {
//     if (response?.statusCode && response.statusCode !== 200) return null;
//     const payload = response?.data ?? {};
//     const raw = payload.email ?? payload.message ?? payload;
//     if (!raw || typeof raw !== 'object') return null;
//     const normalized = normalizeOutsideMail(raw);
//     return {
//         ...normalized,
//         user: userSummary(payload.user) || normalized.user,
//     };
// };

// const Field = ({ label, value }: { label: string; value: string }) => {
//     if (!value.trim()) return null;
//     return (
//         <div className="admin-outside-mail-dialog__row">
//             <span className="admin-outside-mail-dialog__label">{label}</span>
//             <span className="admin-outside-mail-dialog__value">{value}</span>
//         </div>
//     );
// };

// const OutsideMailDialog = ({ userId, email, onClose }: OutsideMailDialogProps) => {
//     const [message, setMessage] = useState(email);
//     const [loadingBody, setLoadingBody] = useState(!email.body && !email.bodyText);
//     const [bodyError, setBodyError] = useState('');

//     useEffect(() => {
//         setMessage(email);
//         if (email.body || email.bodyText) {
//             setLoadingBody(false);
//             setBodyError('');
//             return;
//         }

//         let cancelled = false;
//         const load = async () => {
//             setLoadingBody(true);
//             setBodyError('');
//             try {
//                 const ownerId = userId || email.user?.id;
//                 const response = await adminGetOutsideMailEmail(ownerId, email.id);
//                 if (cancelled) return;
//                 const detail = readDetail(response);
//                 if (!detail) {
//                     setBodyError(
//                         response?.data?.error
//                         || response?.data?.message
//                         || response?.message
//                         || 'The message body could not be loaded.'
//                     );
//                     return;
//                 }
//                 setMessage((current) => mergeOutsideMailDetail(current, detail));
//             } catch (error) {
//                 console.error('Failed to load outside mail email', error);
//                 if (!cancelled) setBodyError('The message body could not be loaded.');
//             } finally {
//                 if (!cancelled) setLoadingBody(false);
//             }
//         };

//         load();
//         return () => {
//             cancelled = true;
//         };
//     }, [email, userId]);

//     const htmlBody = message.body && looksLikeHtml(message.body) ? message.body : '';
//     const plainBody = message.bodyText || (!htmlBody ? message.body : '');

//     return (
//         <BaseModal
//             isOpen
//             onClose={onClose}
//             zIndex={1060}
//             closeOnBackdrop
//             closeOnEsc
//             draggable
//             showBackdrop
//             dragHandleSelector=".drag-handle"
//             width="min(100vw, 1100px)"
//             maxWidth="95vw"
//         >
//             <div className="admin-outside-mail-dialog">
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
//                             <h5 className="modal-title modal-title-center" title={message.subject || 'Email'}>
//                                 {message.subject || '(No subject)'}
//                             </h5>
//                             <button
//                                 type="button"
//                                 className="btn-close hover-link btn icon-hover-effect"
//                                 onClick={onClose}
//                                 aria-label="Close"
//                             >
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
//                         <div className="modal-body admin-outside-mail-dialog__body-wrap">
//                             <Field label="Subject" value={message.subject || '(No subject)'} />
//                             <Field label="From" value={message.from} />
//                             <Field label="To" value={message.to} />
//                             <Field label="Cc" value={message.cc} />
//                             <Field label="Bcc" value={message.bcc} />
//                             <Field label="Date" value={formatMailDate(message.date)} />
//                             <Field label="Domain" value={message.outsideDomain} />
//                             <div className="admin-outside-mail-dialog__message">
//                                 {loadingBody ? (
//                                     <div className="admin-outside-mail-dialog__status d-flex justify-content-center align-items-center py-3">
//                                         <div style={{ width: 28, height: 28, border: '3px solid #e0e0e0', borderTop: '3px solid #0097ef', borderRadius: '50%', animation: 'spin 0.75s linear infinite' }} />
//                                     </div>
//                                 ) : htmlBody ? (
//                                     <EmailBody html={htmlBody} />
//                                 ) : plainBody ? (
//                                     <p className="admin-outside-mail-dialog__plain">{plainBody}</p>
//                                 ) : (
//                                     <p className="admin-outside-mail-dialog__status">
//                                         {bodyError || 'This email has no message body.'}
//                                     </p>
//                                 )}
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </BaseModal>
//     );
// };

// export default OutsideMailDialog;



import BaseModal from '@components/ui/BaseModal';
import EmailBody from '@components/ui/email/EmailBody';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
import closeIcon from '@images/close-icon.svg';
import closeIconHover from '@images/close-icon-hover.svg';
import { adminGetOutsideMailEmail } from '@services/adminService/adminService';
import { useEffect, useState } from 'react';


export interface OutsideMailParty {
    name: string;
    email: string;
}

export interface OutsideMailAttachment {
    id: string;
    filename: string;
    contentType: string;
    size: number;
    cid: string | null;
    contentDisposition: string | null;
    downloadUrl?: string;
}

export interface OutsideMailUserSummary {
    id: string;
    name: string;
    email: string;
    domain: string;
    initial: string;
    status: 'active' | 'inactive';
}

export interface OutsideMailPreview {
    id: string;
    type: 'sent' | 'received' | '';
    direction: 'sent' | 'received' | '';
    from: string;
    to: string;
    cc: string;
    bcc: string;
    fromList: OutsideMailParty[];
    toList: OutsideMailParty[];
    ccList: OutsideMailParty[];
    bccList: OutsideMailParty[];
    subject: string;
    outsideDomain: string;
    outsideDomains: string[];
    outsideAddresses: string[];
    date: string | null;
    sentByUser: boolean;
    body: string;
    bodyText: string;
    hasBody: boolean;
    messageId: string;
    attachments: OutsideMailAttachment[];
    user: OutsideMailUserSummary | null;
    reason: string;
}

interface OutsideMailDialogProps {
    userId?: string;
    email: OutsideMailPreview;
    onClose: () => void;
}

const textValue = (value: unknown): string => (typeof value === 'string' ? value : '');

const looksLikeHtml = (value: string): boolean => /<\/?[a-z][\s\S]*>/i.test(value);

export const formatMailDate = (value: string | null, style: 'medium' | 'full' = 'full'): string => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: style === 'full' ? 'full' : 'medium',
        timeStyle: 'short',
    }).format(date);
};

export const formatBytes = (bytes: number): string => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
        size /= 1024;
        unit += 1;
    }
    const digits = unit === 0 ? 0 : size >= 10 ? 0 : 2;
    return `${size.toFixed(digits)} ${units[unit]}`;
};

export const prettyDomain = (host: string): string => {
    const raw = String(host || '').trim().toLowerCase();
    if (!raw) return '';
    const known: Record<string, string> = {
        'gmail.com': 'Gmail',
        'googlemail.com': 'Gmail',
        'yahoo.com': 'Yahoo',
        'yahoo.co.in': 'Yahoo',
        'outlook.com': 'Outlook',
        'hotmail.com': 'Hotmail',
        'live.com': 'Live',
        'icloud.com': 'iCloud',
        'me.com': 'iCloud',
        'proton.me': 'Proton',
        'protonmail.com': 'Proton',
        'aol.com': 'AOL',
        'zoho.com': 'Zoho',
    };
    if (known[raw]) return known[raw];
    const base = raw.replace(/^www\./, '');
    const label = base.split('.')[0] || base;
    return label.charAt(0).toUpperCase() + label.slice(1);
};

const partyList = (raw: unknown): OutsideMailParty[] => {
    if (!Array.isArray(raw)) return [];
    return raw
        .map((item) => {
            if (!item || typeof item !== 'object') return null;
            const email = textValue((item as any).email || (item as any).address).trim();
            if (!email) return null;
            const name = textValue((item as any).name).trim();
            return {
                name: name && name.toLowerCase() !== email.toLowerCase() ? name : '',
                email,
            };
        })
        .filter((item): item is OutsideMailParty => item !== null);
};

const attachmentList = (raw: unknown): OutsideMailAttachment[] => {
    if (!Array.isArray(raw)) return [];
    const result: OutsideMailAttachment[] = [];
    raw.forEach((item, index) => {
        if (!item || typeof item !== 'object') return;
        const filename = textValue((item as any).filename || (item as any).customFileName);
        const contentType = textValue((item as any).contentType);
        if (!filename && !contentType) return;
        const downloadUrl = textValue((item as any).downloadUrl) || undefined;
        result.push({
            id: textValue((item as any).id) || `idx:${index}`,
            filename: filename || `attachment-${index + 1}`,
            contentType,
            size: Number((item as any).size) || 0,
            cid: typeof (item as any).cid === 'string' ? (item as any).cid : null,
            contentDisposition: typeof (item as any).contentDisposition === 'string'
                ? (item as any).contentDisposition
                : null,
            ...(downloadUrl !== undefined && { downloadUrl }),
        });
    });
    return result;
};

const userSummary = (raw: any): OutsideMailUserSummary | null => {
    const id = typeof raw?.id === 'string' ? raw.id.trim() : (raw?._id != null ? String(raw._id) : '');
    if (!id) return null;
    const name = textValue(raw?.name || raw?.username).trim();
    const email = textValue(raw?.email).trim();
    const initialSource = textValue(raw?.initial).trim();
    return {
        id,
        name: name || email || 'User',
        email,
        domain: textValue(raw?.domain || raw?.service).trim(),
        initial: (initialSource || name || email || 'U').charAt(0).toUpperCase(),
        status: raw?.status === 'inactive' ? 'inactive' : 'active',
    };
};

const directionValue = (raw: any): 'sent' | 'received' | '' => {
    for (const candidate of [raw?.direction, raw?.type]) {
        const value = String(candidate || '').trim().toLowerCase();
        if (value === 'sent' || value === 'outbound') return 'sent';
        if (value === 'received' || value === 'inbound') return 'received';
    }
    return '';
};

export const normalizeOutsideMail = (raw: any, index = 0): OutsideMailPreview => {
    const fromList = partyList(raw?.fromList);
    const toList = partyList(raw?.toList);
    const ccList = partyList(raw?.ccList);
    const bccList = partyList(raw?.bccList);
    const outsideDomains = Array.isArray(raw?.outsideDomains)
        ? raw.outsideDomains.filter((item: unknown): item is string => typeof item === 'string' && item.trim() !== '')
        : (typeof raw?.outsideDomain === 'string' && raw.outsideDomain
            ? raw.outsideDomain.split(',').map((item: string) => item.trim()).filter(Boolean)
            : []);
    const outsideAddresses = Array.isArray(raw?.outsideAddresses)
        ? raw.outsideAddresses.filter((item: unknown): item is string => typeof item === 'string' && item.trim() !== '')
        : [];
    const direction = directionValue(raw);
    const body = textValue(raw?.body ?? raw?.html ?? raw?.bodyHtml ?? raw?.htmlBody);
    const bodyText = textValue(raw?.bodyText ?? raw?.text ?? raw?.textBody ?? raw?.plainText);

    return {
        id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id : `outside-mail-${index}`,
        type: direction,
        direction,
        from: textValue(raw?.from),
        to: textValue(raw?.to),
        cc: textValue(raw?.cc),
        bcc: textValue(raw?.bcc),
        fromList,
        toList,
        ccList,
        bccList,
        subject: textValue(raw?.subject),
        outsideDomain: outsideDomains.join(', ') || textValue(raw?.outsideDomain),
        outsideDomains,
        outsideAddresses,
        date: typeof raw?.date === 'string' && raw.date ? raw.date : null,
        sentByUser: Boolean(raw?.sentByUser),
        body,
        bodyText,
        hasBody: Boolean(raw?.hasBody ?? (body.trim() || bodyText.trim())),
        messageId: textValue(raw?.messageId),
        attachments: attachmentList(raw?.attachments),
        user: userSummary(raw?.user),
        reason: textValue(raw?.reason),
    };
};

export const mergeOutsideMailDetail = (
    current: OutsideMailPreview,
    detail: Partial<OutsideMailPreview>,
): OutsideMailPreview => ({
    ...current,
    ...detail,
    from: detail.from || current.from,
    to: detail.to || current.to,
    cc: detail.cc || current.cc,
    bcc: detail.bcc || current.bcc,
    fromList: detail.fromList?.length ? detail.fromList : current.fromList,
    toList: detail.toList?.length ? detail.toList : current.toList,
    ccList: detail.ccList?.length ? detail.ccList : current.ccList,
    bccList: detail.bccList?.length ? detail.bccList : current.bccList,
    subject: detail.subject || current.subject,
    outsideDomain: detail.outsideDomain || current.outsideDomain,
    outsideDomains: detail.outsideDomains?.length ? detail.outsideDomains : current.outsideDomains,
    outsideAddresses: detail.outsideAddresses?.length ? detail.outsideAddresses : current.outsideAddresses,
    date: detail.date || current.date,
    body: detail.body || current.body,
    bodyText: detail.bodyText || current.bodyText,
    hasBody: detail.hasBody ?? (Boolean(detail.body || detail.bodyText) || current.hasBody),
    messageId: detail.messageId || current.messageId,
    attachments: detail.attachments?.length ? detail.attachments : current.attachments,
    type: detail.type || current.type,
    direction: detail.direction || current.direction,
    user: detail.user || current.user,
    reason: detail.reason || current.reason,
});

const readDetail = (response: any): Partial<OutsideMailPreview> | null => {
    if (response?.statusCode && response.statusCode !== 200) return null;
    const payload = response?.data ?? {};
    const raw = payload.email ?? payload.message ?? payload;
    if (!raw || typeof raw !== 'object') return null;
    const normalized = normalizeOutsideMail(raw);
    return {
        ...normalized,
        user: userSummary(payload.user) || normalized.user,
    };
};

const Field = ({ label, value }: { label: string; value: string }) => {
    if (!value.trim()) return null;
    return (
        <div className="admin-mail-dialog-row">
            <span className="admin-mail-dialog-label">{label}</span>
            <span className="admin-mail-dialog-value">{value}</span>
        </div>
    );
};

const OutsideMailDialog = ({ userId, email, onClose }: OutsideMailDialogProps) => {
    const [message, setMessage] = useState(email);
    const [loadingBody, setLoadingBody] = useState(!email.body && !email.bodyText);
    const [bodyError, setBodyError] = useState('');

    useEffect(() => {
        setMessage(email);
        if (email.body || email.bodyText) {
            setLoadingBody(false);
            setBodyError('');
            return;
        }

        let cancelled = false;
        const load = async () => {
            setLoadingBody(true);
            setBodyError('');
            try {
                const ownerId = userId || email.user?.id;
                const response = await adminGetOutsideMailEmail(ownerId, email.id);
                if (cancelled) return;
                const detail = readDetail(response);
                if (!detail) {
                    setBodyError(
                        response?.data?.error
                        || response?.data?.message
                        || response?.message
                        || 'The message body could not be loaded.'
                    );
                    return;
                }
                setMessage((current) => mergeOutsideMailDetail(current, detail));
            } catch (error) {
                console.error('Failed to load outside mail email', error);
                if (!cancelled) setBodyError('The message body could not be loaded.');
            } finally {
                if (!cancelled) setLoadingBody(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [email, userId]);

    const htmlBody = message.body && looksLikeHtml(message.body) ? message.body : '';
    const plainBody = message.bodyText || (!htmlBody ? message.body : '');

    return (
        <BaseModal
            isOpen
            onClose={onClose}
            zIndex={1060}
            closeOnBackdrop
            closeOnEsc
            draggable
            showBackdrop
            dragHandleSelector=".drag-handle"
            width="min(100vw, 1100px)"
            maxWidth="95vw"
        >
            <div className="admin-mail-dialog">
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
                            <h5 className="modal-title modal-title-center" title={message.subject || 'Email'}>
                                {message.subject || '(No subject)'}
                            </h5>
                            <button
                                type="button"
                                className="btn-close hover-link btn icon-hover-effect"
                                onClick={onClose}
                                aria-label="Close"
                            >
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
                        <div className="modal-body admin-mail-dialog-body-wrap">
                            <Field label="Subject" value={message.subject || '(No subject)'} />
                            <Field label="From" value={message.from} />
                            <Field label="To" value={message.to} />
                            <Field label="Cc" value={message.cc} />
                            <Field label="Bcc" value={message.bcc} />
                            <Field label="Date" value={formatMailDate(message.date)} />
                            <Field label="Domain" value={message.outsideDomain} />
                            <div className="admin-mail-dialog-message">
                                {loadingBody ? (
                                    <div className="admin-mail-dialog-status d-flex justify-content-center align-items-center py-3">
                                        <div style={{ width: 28, height: 28, border: '3px solid #e0e0e0', borderTop: '3px solid #0097ef', borderRadius: '50%', animation: 'spin 0.75s linear infinite' }} />
                                    </div>
                                ) : htmlBody ? (
                                    <EmailBody html={htmlBody} />
                                ) : plainBody ? (
                                    <p className="admin-mail-dialog-plain">{plainBody}</p>
                                ) : (
                                    <p className="admin-mail-dialog-status">
                                        {bodyError || 'This email has no message body.'}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </BaseModal>
    );
};

export default OutsideMailDialog;
