import BaseModal from '@components/ui/BaseModal';
import EmailBody from '@components/ui/email/EmailBody';
import InteractiveIcon from '@components/ui/InteractiveIcon';
import arrowPointingOutIcon from '@images/arrows-pointing-out-icon.svg';
import arrowPointingOutIconHover from '@images/arrows-pointing-out-icon-hover.svg';
import closeIcon from '@images/close-icon.svg';
import closeIconHover from '@images/close-icon-hover.svg';
import { adminGetAiGroupRuleMailEmail } from '@services/adminService/adminService';
import { useEffect, useState } from 'react';

export interface AiRuleMailPreview {
    id: string;
    from: string;
    to: string;
    cc: string;
    bcc: string;
    subject: string;
    reason: string;
    date: string | null;
    body: string;
    bodyText: string;
    userId?: string;
}

interface AiRuleMailDialogProps {
    userId: string;
    email: AiRuleMailPreview;
    onClose: () => void;
}

const textValue = (value: unknown): string => (typeof value === 'string' ? value : '');
const looksLikeHtml = (value: string): boolean => /<\/?[a-z][\s\S]*>/i.test(value);

const formatMailDate = (value: string | null): string => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'full',
        timeStyle: 'short',
    }).format(date);
}; 

const readDetail = (response: any): Partial<AiRuleMailPreview> | null => {
    if (response?.statusCode && response.statusCode !== 200) return null;
    const raw = response?.data?.email;
    if (!raw || typeof raw !== 'object') return null;
    return {
        from: textValue(raw.from),
        to: textValue(raw.to),
        cc: textValue(raw.cc),
        bcc: textValue(raw.bcc),
        subject: textValue(raw.subject),
        reason: textValue(raw.reason),
        date: typeof raw.date === 'string' && raw.date ? raw.date : undefined,
        body: textValue(raw.body),
        bodyText: textValue(raw.bodyText),
    };
};

const Field = ({ label, value, always }: { label: string; value: string; always?: boolean }) => {
    if (!always && !value.trim()) return null;
    return (
        <div className="admin-outside-mail-dialog__row">
            <span className="admin-outside-mail-dialog__label">{label}</span>
            <span className="admin-outside-mail-dialog__value">{value || '—'}</span>
        </div>
    );
};

const AiRuleMailDialog = ({ userId, email, onClose }: AiRuleMailDialogProps) => {
    const [detail, setDetail] = useState(email);
    const [loading, setLoading] = useState(true);
    const [bodyError, setBodyError] = useState('');

    useEffect(() => {                                           
        let cancelled = false;
        setDetail(email);
        const load = async () => {
            if (!userId) {
                setLoading(false);
                return;
            }
            setLoading(true);
            setBodyError('');
            try {
                const response = await adminGetAiGroupRuleMailEmail(userId, email.id);
                if (cancelled) return;
                const next = readDetail(response);
                if (!next) {
                    setBodyError(
                        response?.data?.error
                        || response?.data?.message
                        || response?.message
                        || 'This email could not be loaded.',
                    );
                    return;
                }
                setDetail((current) => ({             
                    ...current,
                    ...next,
                    from: next.from || current.from,
                    to: next.to || current.to,
                    cc: next.cc || current.cc,
                    bcc: next.bcc || current.bcc,
                    subject: next.subject || current.subject,
                    reason: next.reason || current.reason,
                    body: next.body || current.body,
                    bodyText: next.bodyText || current.bodyText,
                    date: next.date || current.date,
                }));
            }                                                    
            catch (error) {
                console.error('Failed to load AI rule email', error);
                if (!cancelled) setBodyError('This email could not be loaded.');
            } 
            finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, [userId, email.id]);
                                                                
    const htmlBody = looksLikeHtml(detail.body) ? detail.body : '';
    const plainBody = detail.bodyText || (!htmlBody ? detail.body : '');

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
            <div className="admin-outside-mail-dialog">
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
                            <h5 className="modal-title modal-title-center" title={detail.subject || 'Email'}>
                                {detail.subject || '(No subject)'} 
                            </h5>                                     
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
                        <div className="modal-body admin-outside-mail-dialog__body-wrap">
                            <Field label="Subject" value={detail.subject || '(No subject)'} always />
                            <Field label="From" value={detail.from} always />
                            <Field label="To" value={detail.to} always />
                            <Field label="Cc" value={detail.cc} />
                            <Field label="Bcc" value={detail.bcc} />
                            <Field label="Date" value={formatMailDate(detail.date)} always />
                            <div className="admin-outside-mail-dialog__message">
                                {loading && !plainBody && !htmlBody ? (
                                    <p className="admin-outside-mail-dialog__status">Loading email…</p>
                                ) : htmlBody ? (                                 
                                    <EmailBody html={htmlBody} />                               
                                ) : plainBody ? (                                        
                                    <p className="admin-outside-mail-dialog__plain">{plainBody}</p>
                                ) : (                                                
                                    <p className="admin-outside-mail-dialog__status">
                                        {bodyError || 'No message body is stored for this email.'}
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

export default AiRuleMailDialog;                               























