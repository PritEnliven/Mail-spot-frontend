// import AppLoader from "@components/layout/AppLoader";
// import BaseModal from "@components/ui/BaseModal";
// import InteractiveIcon from "@components/ui/InteractiveIcon";
// import { showError, showSuccess } from "@components/ui/toast/toastNotification";
// import { useAuth } from "@context/AuthContext";
// import { pageStyles, usePageStylesheet } from "@hooks/usePageStyleSheet";
// import arrowPointingOutIconHover from "@images/arrows-pointing-out-icon-hover.svg";
// import arrowPointingOutIcon from "@images/arrows-pointing-out-icon.svg";
// import closeIconHover from "@images/close-icon-hover.svg";
// import closeIcon from "@images/close-icon.svg";
// import {
//   addOrgUser,
//   bulkAddOrgUsers,
//   changeOrgUserRole,
//   getOrgDefaults,
//   getOrgUsers,
//   removeOrgUser,
//   type OrgDefaults,
//   type OrgMember,
// } from "@services/org/orgAdminService";
// import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import { userStorage } from '@utils/userStorage';

// const ModalDragHeader = ({
//   title,
//   onClose,
//   titleId,
// }: {
//   title: string;
//   onClose: () => void;
//   titleId?: string;
// }) => (
//   <div className="modal-header drag-handle">
//     <button type="button" className="expand-btn btn hover-link icon-hover-effect drag-handle-btn">
//       <InteractiveIcon
//         defaultIcon={arrowPointingOutIcon}
//         hoverIcon={arrowPointingOutIconHover}
//         activeIcon=""
//         isActive={false}
//         alt=""
//         className="interactive-icon hover-image"
//         renderAs="img"
//         tooltip="Move"
//       />
//     </button>
//     <h5 className="modal-title modal-title-center" id={titleId}>{title}</h5>
//     <button
//       type="button"
//       className="btn-close hover-link btn icon-hover-effect"
//       onClick={onClose}
//       aria-label="Close"
//     >
//       <InteractiveIcon
//         defaultIcon={closeIcon}
//         hoverIcon={closeIconHover}
//         activeIcon=""
//         isActive={false}
//         alt=""
//         className="interactive-icon hover-image"
//         renderAs="img"
//         tooltip=""
//       />
//     </button>
//   </div>
// );

// // ─── Shared style helpers ─────────────────────────────────────────────────────

// const Badge = ({
//   children,
//   color,
// }: {
//   children: React.ReactNode;
//   color: "blue" | "green" | "gray" | "red" | "orange";
// }) => {
//   const colorMap: Record<string, React.CSSProperties> = {
//     blue:   { background: "#dbeafe", color: "#1d4ed8" },
//     green:  { background: "#dcfce7", color: "#166534" },
//     gray:   { background: "#f3f4f6", color: "#374151" },
//     red:    { background: "#fee2e2", color: "#b91c1c" },
//     orange: { background: "#ffedd5", color: "#c2410c" },
//   };
//   return (
//     <span style={{ ...colorMap[color], borderRadius: 6, padding: "2px 8px", fontSize: "0.72rem", fontWeight: 600, display: "inline-block" }}>
//       {children}
//     </span>
//   );
// };

// const Field = ({
//   label,
//   required,
//   error,
//   children,
//   style,
// }: {
//   label: string;
//   required?: boolean;
//   error?: string;
//   children: React.ReactNode;
//   style?: React.CSSProperties;
// }) => (
//   <div className="form-group mb-3" style={style}>
//     <label className={`control-label${required ? " required" : ""}`} style={{ display: "block", marginBottom: 4, fontSize: "0.82rem", fontWeight: 500 }}>
//       {label}
//     </label>
//     {children}
//     {error && <span className="invalid-feedback" style={{ display: "block" }}>{error}</span>}
//   </div>
// );

// const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
//   <input {...props} className={`form-control${props.className ? " " + props.className : ""}`} />
// );

// const Select = ({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { label: string; value: string }[] }) => (
//   <select className="form-control" value={value} onChange={e => onChange(e.target.value)} style={{ height: 38 }}>
//     {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
//   </select>
// );

// const SECURE_OPTIONS = [
//   { label: "SSL / TLS (recommended)", value: "tls" },
//   { label: "STARTTLS", value: "starttls" },
//   { label: "None", value: "none" },
// ];

// const SectionTitle = ({ children }: { children: React.ReactNode }) => (
//   <p style={{ fontSize: "0.75rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", margin: "16px 0 8px", borderBottom: "1px solid #f3f4f6", paddingBottom: 4 }}>
//     {children}
//   </p>
// );

// // ─── Add User Modal ───────────────────────────────────────────────────────────

// interface AddUserModalProps {
//   isOpen: boolean;
//   onClose: () => void;
//   onSuccess: () => void;
// }

// interface ImapForm { imapHost: string; imapPort: string; imapSecureType: string; appPassword: string }
// interface SmtpForm  { smtpHost: string; smtpPort: string; smtpSecureType: string; smtpUsername: string; smtpPassword: string }

// const emptyImap = (): ImapForm => ({ imapHost: "", imapPort: "993",  imapSecureType: "tls", appPassword: "" });
// const emptySmtp = (): SmtpForm  => ({ smtpHost: "", smtpPort: "465",  smtpSecureType: "tls", smtpUsername: "", smtpPassword: "" });

// export const AddUserModal = ({ isOpen, onClose, onSuccess }: AddUserModalProps) => {
//   const [email, setEmail]       = useState("");
//   const [username, setUsername] = useState("");
//   const [imap, setImap]         = useState<ImapForm>(emptyImap());
//   const [smtp, setSmtp]         = useState<SmtpForm>(emptySmtp());
//   const [loading, setLoading]   = useState(false);
//   const [defaultsLoading, setDefaultsLoading] = useState(false);
//   const [errors, setErrors]     = useState<Record<string, string>>({});
//   const [showPwd, setShowPwd]   = useState(false);
//   const [showSmtpPwd, setShowSmtpPwd] = useState(false);

//   // Fetch org defaults when modal opens
//   useEffect(() => {
//     if (!isOpen) return;
//     setDefaultsLoading(true);
//     getOrgDefaults()
//       .then((res: any) => {
//         // Response shape: { statusCode, data: { success, imap, smtp } }
//         const d: OrgDefaults | undefined = res?.data ?? res;
//         if (d?.imap && d?.smtp) {
//           setImap(prev => ({
//             ...prev,
//             imapHost:       d.imap.imapHost       ?? prev.imapHost,
//             imapPort:       String(d.imap.imapPort ?? prev.imapPort),
//             imapSecureType: d.imap.imapSecureType  ?? prev.imapSecureType,
//           }));
//           setSmtp(prev => ({
//             ...prev,
//             smtpHost:       d.smtp.smtpHost        ?? prev.smtpHost,
//             smtpPort:       String(d.smtp.smtpPort  ?? prev.smtpPort),
//             smtpSecureType: d.smtp.smtpSecureType   ?? prev.smtpSecureType,
//           }));
//         }
//       })
//       .finally(() => setDefaultsLoading(false));
//   }, [isOpen]);

//   const reset = () => {
//     setEmail(""); setUsername(""); setImap(emptyImap()); setSmtp(emptySmtp());
//     setErrors({}); setShowPwd(false); setShowSmtpPwd(false);
//   };

//   const handleClose = () => { reset(); onClose(); };

//   // Did the admin fill in IMAP or SMTP? (determines if we include the blocks)
//   const hasImapData = imap.appPassword.trim() || imap.imapHost.trim();
//   const hasSmtpData = smtp.smtpPassword.trim() || smtp.smtpHost.trim();

//   const validate = (): boolean => {
//     const e: Record<string, string> = {};
//     if (!email.trim()) e.email = "Email is required";
//     else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Invalid email";
//     if (hasImapData) {
//       if (!imap.imapHost.trim()) e.imapHost = "IMAP host is required when providing credentials";
//       if (!imap.appPassword.trim()) e.appPassword = "App password is required";
//     }
//     if (hasSmtpData) {
//       if (!smtp.smtpHost.trim()) e.smtpHost = "SMTP host is required when providing credentials";
//       if (!smtp.smtpPassword.trim()) e.smtpPassword = "SMTP password is required";
//     }
//     setErrors(e);
//     return Object.keys(e).length === 0;
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!validate()) return;
//     setLoading(true);
//     try {
//       const payload: any = {
//         email: email.trim(),
//         username: username.trim() || undefined,
//       };

//       // Include imap/smtp only when the admin provided credentials
//       if (hasImapData && imap.appPassword.trim()) {
//         payload.imap = {
//           imapHost:       imap.imapHost.trim(),
//           imapPort:       Number(imap.imapPort) || 993,
//           imapSecureType: imap.imapSecureType,
//           appPassword:    imap.appPassword.trim(),
//         };
//       }
//       if (hasSmtpData && smtp.smtpPassword.trim()) {
//         payload.smtp = {
//           smtpHost:       smtp.smtpHost.trim(),
//           smtpPort:       Number(smtp.smtpPort) || 465,
//           smtpSecureType: smtp.smtpSecureType,
//           smtpUsername:   smtp.smtpUsername.trim() || email.trim(),
//           smtpPassword:   smtp.smtpPassword.trim(),
//         };
//       }

//       const res = await addOrgUser(payload);
//       // API shape: { statusCode, data: { success, ... } }
//       const body = res?.data ?? res;
//       if (body?.success || res?.statusCode === 200 || res?.statusCode === 201) {
//         const preConfigured = !!(payload.imap && payload.smtp);
//         showSuccess(preConfigured
//           ? "User added. Mailbox pre-configured — they can sign in directly."
//           : "User added. Welcome email sent — they'll set up their mailbox on first sign-in.");
//         reset();
//         onSuccess();
//         onClose();
//       } else if (res?.statusCode === 409) {
//         showError("This user is already a member.");
//       } else {
//         showError(body?.message || body?.error || res?.message || "Failed to add user");
//       }
//     } catch (err: any) {
//       showError(err?.message || "Something went wrong");
//     } finally {
//       setLoading(false);
//     }
//   };

//   if (!isOpen) return null;

//   return (
//     <BaseModal
//       isOpen
//       onClose={handleClose}
//       zIndex={1055}
//       closeOnBackdrop
//       closeOnEsc
//       draggable
//       showBackdrop
//       dragHandleSelector=".drag-handle"
//       width="min(100vw, 520px)"
//       maxWidth="95vw"
//     >
//       <div className="modal-center-draggable">
//         <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable m-0" style={{ maxWidth: 520 }}>
//           <div className="modal-content">
//             <ModalDragHeader title="Add User" onClose={handleClose} />

//             <form onSubmit={handleSubmit}>
//               <div className="modal-body" style={{ maxHeight: "70vh", overflowY: "auto" }}>

//               {/* ── Basic info ── */}
//               <SectionTitle>Account</SectionTitle>
//               <Field label="Email" required error={errors.email}>
//                 <Input type="email" placeholder="alice@example.com" value={email}
//                   onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: "" })); }} />
//               </Field>
//               <Field label="Username">
//                 <Input type="text" placeholder="alice" value={username}
//                   onChange={e => setUsername(e.target.value)} />
//               </Field>

//               {/* ── IMAP ── */}
//               <SectionTitle>
//                 IMAP Configuration
//               </SectionTitle>
//               {defaultsLoading && (
//                 <p style={{ fontSize: "0.78rem", color: "#6b7280" }}>Loading defaults…</p>
//               )}

//               <div style={{ display: "flex", gap: 10 }}>
//                 <div style={{ flex: 2 }}>
//                   <Field label="IMAP Host" error={errors.imapHost}>
//                     <Input type="text" placeholder="imap.example.com" value={imap.imapHost}
//                       onChange={e => { setImap(p => ({ ...p, imapHost: e.target.value })); setErrors(p => ({ ...p, imapHost: "" })); }} />
//                   </Field>
//                 </div>
//                 <div style={{ flex: 1 }}>
//                   <Field label="Port">
//                     <Input type="number" placeholder="993" value={imap.imapPort}
//                       onChange={e => setImap(p => ({ ...p, imapPort: e.target.value }))} />
//                   </Field>
//                 </div>
//               </div>

//               <Field label="Security Type">
//                 <Select value={imap.imapSecureType} onChange={v => setImap(p => ({ ...p, imapSecureType: v }))} options={SECURE_OPTIONS} />
//               </Field>

//               <Field label="App Password (IMAP)" error={errors.appPassword}>
//                 <div style={{ position: "relative" }}>
//                   <Input type={showPwd ? "text" : "password"} placeholder="imap-app-password" value={imap.appPassword}
//                     style={{ paddingRight: 40 }}
//                     onChange={e => { setImap(p => ({ ...p, appPassword: e.target.value })); setErrors(p => ({ ...p, appPassword: "" })); }} />
//                   <button type="button" onClick={() => setShowPwd(v => !v)}
//                     style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#6b7280", fontSize: "0.78rem" }}>
//                     {showPwd ? "Hide" : "Show"}
//                   </button>
//                 </div>
//               </Field>

//               {/* ── SMTP ── */}
//               <div style={{ display: "flex", gap: 10 }}>
//                 <div style={{ flex: 2 }}>
//                   <Field label="SMTP Host" error={errors.smtpHost}>
//                     <Input type="text" placeholder="smtp.example.com" value={smtp.smtpHost}
//                       onChange={e => { setSmtp(p => ({ ...p, smtpHost: e.target.value })); setErrors(p => ({ ...p, smtpHost: "" })); }} />
//                   </Field>
//                 </div>
//                 <div style={{ flex: 1 }}>
//                   <Field label="Port">
//                     <Input type="number" placeholder="465" value={smtp.smtpPort}
//                       onChange={e => setSmtp(p => ({ ...p, smtpPort: e.target.value }))} />
//                   </Field>
//                 </div>
//               </div>

//               <Field label="Security Type">
//                 <Select value={smtp.smtpSecureType} onChange={v => setSmtp(p => ({ ...p, smtpSecureType: v }))} options={SECURE_OPTIONS} />
//               </Field>

//               <Field label="SMTP Password" error={errors.smtpPassword}>
//                 <div style={{ position: "relative" }}>
//                   <Input type={showSmtpPwd ? "text" : "password"} placeholder="smtp-password" value={smtp.smtpPassword}
//                     style={{ paddingRight: 40 }}
//                     onChange={e => { setSmtp(p => ({ ...p, smtpPassword: e.target.value })); setErrors(p => ({ ...p, smtpPassword: "" })); }} />
//                   <button type="button" onClick={() => setShowSmtpPwd(v => !v)}
//                     style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#6b7280", fontSize: "0.78rem" }}>
//                     {showSmtpPwd ? "Hide" : "Show"}
//                   </button>
//                 </div>
//               </Field>
//             </div>

//             <div className="modal-footer">
//               <button type="button" className="btn-new" onClick={handleClose}>Cancel</button>
//               <button type="submit" className="btn-new btn-new-bg" disabled={loading}>
//                 {loading ? "Adding…" : "Add User"}
//               </button>
//             </div>
//           </form>
//           </div>
//         </div>
//       </div>
//     </BaseModal>
//   );
// };

// // ─── CSV Import Modal ─────────────────────────────────────────────────────────

// interface CsvModalProps {
//   isOpen: boolean;
//   onClose: () => void;
//   onSuccess: () => void;
// }

// interface BulkResult {
//   added: Array<{ email: string; username: string; existing: boolean }>;
//   failed: Array<{ email: string; reason?: string }>;
//   message: string;
// }

// interface SharedServerForm {
//   imapHost: string; imapPort: string; imapSecureType: string;
//   smtpHost: string; smtpPort: string; smtpSecureType: string;
// }

// const emptyShared = (): SharedServerForm => ({
//   imapHost: "", imapPort: "993", imapSecureType: "tls",
//   smtpHost: "", smtpPort: "465", smtpSecureType: "tls",
// });

// const SAMPLE_USERS_CSV = [
//   "email,username,appPassword,smtpPassword",
//   "alice@acme.com,alice,alice_imap_pass,alice_smtp_pass",
//   "bob@acme.com,bob,bob_imap_pass,bob_smtp_pass",
//   "charlie@acme.com,,,",
// ].join("\n");

// const SAMPLE_CSV_MAX_BYTES = 10 * 1024 * 1024;

// const downloadSampleCsv = () => {
//   const url = URL.createObjectURL(new Blob([SAMPLE_USERS_CSV], { type: "text/csv;charset=utf-8" }));
//   const link = document.createElement("a");
//   link.href = url;
//   link.download = "sample-users.csv";
//   document.body.appendChild(link);
//   link.click();
//   link.remove();
//   URL.revokeObjectURL(url);
// };

// export const CsvImportModal = ({ isOpen, onClose, onSuccess }: CsvModalProps) => {
//   const [file, setFile]         = useState<File | null>(null);
//   const [shared, setShared]     = useState<SharedServerForm>(emptyShared());
//   const [loading, setLoading]   = useState(false);
//   const [result, setResult]     = useState<BulkResult | null>(null);
//   const [defaultsLoading, setDefaultsLoading] = useState(false);
//   const fileRef = useRef<HTMLInputElement>(null);

//   // Fetch org defaults when modal opens
//   useEffect(() => {
//     if (!isOpen) return;
//     setDefaultsLoading(true);
//     getOrgDefaults()
//       .then((res: any) => {
//         // Response shape: { statusCode, data: { success, imap, smtp } }
//         const d: OrgDefaults | undefined = res?.data ?? res;
//         if (d?.imap && d?.smtp) {
//           setShared(prev => ({
//             ...prev,
//             imapHost:       d.imap.imapHost       ?? prev.imapHost,
//             imapPort:       String(d.imap.imapPort  ?? prev.imapPort),
//             imapSecureType: d.imap.imapSecureType  ?? prev.imapSecureType,
//             smtpHost:       d.smtp.smtpHost        ?? prev.smtpHost,
//             smtpPort:       String(d.smtp.smtpPort  ?? prev.smtpPort),
//             smtpSecureType: d.smtp.smtpSecureType  ?? prev.smtpSecureType,
//           }));
//         }
//       })
//       .finally(() => setDefaultsLoading(false));
//   }, [isOpen]);

//   const reset = () => {
//     setFile(null); setResult(null); setShared(emptyShared());
//     if (fileRef.current) fileRef.current.value = "";
//   };
//   const handleClose = () => { reset(); onClose(); };

//   const hasSharedServers = shared.imapHost.trim() || shared.smtpHost.trim();

//   const handleFileChange = (next: File | null) => {
//     if (next && next.size > SAMPLE_CSV_MAX_BYTES) {
//       showError("CSV file must be 10MB or smaller");
//       if (fileRef.current) fileRef.current.value = "";
//       setFile(null);
//       return;
//     }
//     setFile(next);
//   };

//   const handleUpload = async () => {
//     if (!file) { showError("Please select a CSV file"); return; }
//     if (file.size > SAMPLE_CSV_MAX_BYTES) { showError("CSV file must be 10MB or smaller"); return; }
//     setLoading(true);
//     try {
//       const sharedPayload = hasSharedServers ? {
//         imapHost:       shared.imapHost.trim(),
//         imapPort:       Number(shared.imapPort) || 993,
//         imapSecureType: shared.imapSecureType,
//         smtpHost:       shared.smtpHost.trim(),
//         smtpPort:       Number(shared.smtpPort) || 465,
//         smtpSecureType: shared.smtpSecureType,
//       } : undefined;

//       const res = await bulkAddOrgUsers(file, sharedPayload);
//       // API shape: { statusCode, data: { success, added, failed, message } }
//       const body = res?.data ?? res;
//       if (body?.success || res?.statusCode === 200) {
//         setResult({ added: body.added ?? [], failed: body.failed ?? [], message: body.message ?? "" });
//         onSuccess();
//       } else {
//         showError(body?.message || res?.message || "Bulk import failed");
//       }
//     } catch (err: any) {
//       showError(err?.message || "Something went wrong");
//     } finally {
//       setLoading(false);
//     }
//   };

//   if (!isOpen) return null;
   
//   return (
//     <BaseModal
//       isOpen
//       onClose={handleClose}
//       zIndex={1055}
//       closeOnBackdrop
//       closeOnEsc
//       draggable
//       showBackdrop
//       dragHandleSelector=".drag-handle"
//       width="min(100vw, 560px)"
//       maxWidth="95vw"
//     >
//       <div className="modal-center-draggable">
//         <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable m-0" style={{ maxWidth: 560 }}>
//           <div className="modal-content">
//             <ModalDragHeader title="Import Users" onClose={handleClose} />

//             <div className="modal-body" style={{ maxHeight: "75vh", overflowY: "auto", padding: 16 }}>
//             {!result ? (
//               <>
//                 {defaultsLoading && <p style={{ fontSize: "0.78rem", color: "#6b7280" }}>Loading defaults…</p>}

//                 <div style={{ display: "flex", gap: 10 }}>
//                   <div style={{ flex: 2 }}>
//                     <Field label="IMAP Host">
//                       <Input type="text" placeholder="imap.example.com" value={shared.imapHost}
//                         onChange={e => setShared(p => ({ ...p, imapHost: e.target.value }))} />
//                     </Field>
//                   </div>
//                   <div style={{ flex: 1 }}>
//                     <Field label="Port">
//                       <Input type="number" placeholder="993" value={shared.imapPort}
//                         onChange={e => setShared(p => ({ ...p, imapPort: e.target.value }))} />
//                     </Field>
//                   </div>
//                 </div>
                 
//                 <Field label="IMAP Security">
//                   <Select value={shared.imapSecureType} onChange={v => setShared(p => ({ ...p, imapSecureType: v }))} options={SECURE_OPTIONS} />
//                 </Field>

//                 <div style={{ display: "flex", gap: 10 }}>
//                   <div style={{ flex: 2 }}>
//                     <Field label="SMTP Host">
//                       <Input type="text" placeholder="smtp.example.com" value={shared.smtpHost}
//                         onChange={e => setShared(p => ({ ...p, smtpHost: e.target.value }))} />
//                     </Field>
//                   </div>
//                   <div style={{ flex: 1 }}>
//                     <Field label="Port">
//                       <Input type="number" placeholder="465" value={shared.smtpPort}
//                         onChange={e => setShared(p => ({ ...p, smtpPort: e.target.value }))} />
//                     </Field>
//                   </div>
//                 </div>
//                 <Field label="SMTP Security">
//                   <Select value={shared.smtpSecureType} onChange={v => setShared(p => ({ ...p, smtpSecureType: v }))} options={SECURE_OPTIONS} />
//                 </Field>

//                 <div style={{ marginTop: 4 }}>
//                   <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
//                     <label style={{ margin: 0, fontSize: 13, fontWeight: 500, color: "#212121" }}>
//                       Import file<span style={{ color: "#e11d48" }}>*</span>
//                     </label>
//                     <span style={{ fontSize: 12, color: "#9ca3af", whiteSpace: "nowrap" }}>CSV — max 10MB</span>
//                   </div>
//                   <style>{`
//                     .org-csv-file-input {
//                       display: block;
//                       width: 100%;
//                       height: 34px;
//                       margin: 0;
//                       padding: 0;                
//                       border: 0;                
//                       background: transparent;                          
//                       box-shadow: none;
//                       color: #6b7280;
//                       font-size: 13px;
//                       line-height: 34px;
//                     }
//                     .org-csv-file-input::file-selector-button {
//                       height: 32px;
//                       margin: 0 12px 0 0;
//                       padding: 0 14px;
//                       border: 1px solid #d1d5db;
//                       border-radius: 6px;
//                       background: #fff;
//                       color: #374151;
//                       font-size: 13px;
//                       font-weight: 500;
//                       line-height: 30px;
//                       vertical-align: middle;
//                       cursor: pointer;
//                     }
//                   `}</style>
//                   <div style={{ background: "#f3f4f6", borderRadius: 8, padding: "10px 12px" }}>
//                     <input
//                       ref={fileRef}
//                       type="file"
//                       accept=".csv,text/csv"
//                       className="org-csv-file-input"
//                       onChange={e => handleFileChange(e.target.files?.[0] ?? null)}
//                     />
//                   </div>
//                   <button
//                     type="button"
//                     onClick={downloadSampleCsv}
//                     style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 10, padding: 0, border: 0, background: "none", color: "#374151", fontSize: 13, lineHeight: "18px", textDecoration: "underline", cursor: "pointer" }}
//                   >
//                     <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
//                       <path d="M10 12.083V3.75M10 12.083c-.583 0-1.674-1.662-2.083-2.083M10 12.083c.584 0 1.674-1.662 2.083-2.083" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
//                       <path d="M16.667 13.75c0 2.068-.432 2.5-2.5 2.5H5.833c-2.068 0-2.5-.432-2.5-2.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
//                     </svg>
//                     Download sample file
//                   </button>
//                 </div>
//               </>
//             ) : (
//               /* ── Results summary ── */
//               <div>
//                 <p style={{ fontWeight: 600, marginBottom: 12, fontSize: "0.9rem" }}>{result.message}</p>
//                 {result.added.length > 0 && (
//                   <div className="mb-3">
//                     <p style={{ color: "#166534", fontWeight: 600 }}>✓ Added: {result.added.length} users</p>
//                     <ul style={{ fontSize: "0.8rem", color: "#374151", paddingLeft: 20, margin: 0 }}>
//                       {result.added.map(u => (
//                         <li key={u.email}>
//                           {u.email}{u.username ? ` (${u.username})` : ""}
//                           {u.existing && <span style={{ color: "#6b7280", marginLeft: 4 }}>— already existed</span>}
//                         </li>
//                       ))}
//                     </ul>
//                   </div>
//                 )}
//                 {result.failed.length > 0 && (
//                   <div>
//                     <p style={{ color: "#b91c1c", fontWeight: 600 }}>✗ Failed: {result.failed.length}</p>
//                     <ul style={{ fontSize: "0.8rem", color: "#374151", paddingLeft: 20, margin: 0 }}>
//                       {result.failed.map((f, i) => (
//                         <li key={i}>{f.email}{f.reason && <span style={{ color: "#6b7280" }}> — {f.reason}</span>}</li>
//                       ))}
//                     </ul>
//                   </div>
//                 )}
//               </div>
//             )}
//           </div>

//           <div className="modal-footer" style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8, padding: 16 }}>
//             <button type="button" className="btn-new" style={{ height: 32, margin: 0, padding: "0 12px", letterSpacing: "normal" }} onClick={handleClose}>
//               {result ? "Close" : "Cancel"}
//             </button>
//             {!result && (
//               <button type="button" className="btn-new btn-new-bg"
//                 style={{ height: 32, margin: 0, padding: "0 12px", letterSpacing: "normal" }}
//                 onClick={handleUpload} disabled={loading || !file}>
//                 {loading ? "Uploading…" : "Upload & Import"}
//               </button>
//             )}
//           </div>
//           </div>
//         </div>
//       </div>
//     </BaseModal>
//   );
// };

// // ─── Confirm Remove Modal ─────────────────────────────────────────────────────

// const ConfirmRemoveModal = ({ isOpen, email, onConfirm, onCancel }: {
//   isOpen: boolean; email: string; onConfirm: () => void; onCancel: () => void;
// }) => {
//   if (!isOpen) return null;
//   return (
//     <BaseModal
//       isOpen
//       onClose={onCancel}
//       zIndex={1055}
//       closeOnBackdrop
//       closeOnEsc
//       draggable
//       showBackdrop
//       dragHandleSelector=".drag-handle"
//       width="min(100vw, 400px)"
//       maxWidth="95vw"
//     >
//       <div className="modal-center-draggable">
//         <div className="modal-dialog modal-dialog-centered m-0" style={{ maxWidth: 400 }}>
//           <div className="modal-content">
//             <ModalDragHeader title="Remove User" onClose={onCancel} />
//             <div className="modal-body">
//               <p>Are you sure you want to remove <strong>{email}</strong> from this organization?</p>
//             </div>
//             <div className="modal-footer">
//               <button type="button" className="btn-new" onClick={onCancel}>Cancel</button>
//               <button type="button" className="btn-new"
//                 style={{ background: "#fee2e2", color: "#b91c1c", borderColor: "#fca5a5" }}
//                 onClick={onConfirm}>Remove</button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </BaseModal>
//   );
// };

// // ─── Main Admin Panel ─────────────────────────────────────────────────────────

// const OrgAdminPanel = () => {
//   const navigate = useNavigate();
//   const { isOrgAdmin, orgName, token } = useAuth();
//   const cssLoaded = usePageStylesheet([pageStyles.headerCss, pageStyles.customCss]);

//   const [users, setUsers]               = useState<OrgMember[]>([]);
//   const [loading, setLoading]           = useState(true);
//   const [addModalOpen, setAddModalOpen] = useState(false);
//   const [csvModalOpen, setCsvModalOpen] = useState(false);
//   const [removeTarget, setRemoveTarget] = useState<OrgMember | null>(null);

//   // Guard: only org admins can access this panel
//   useEffect(() => {
//     if (!token) { navigate("/login", { replace: true }); return; }
//     if (!isOrgAdmin) { navigate("/mail/INBOX", { replace: true }); }
//   }, [isOrgAdmin, token, navigate]);

//   const currentUserId = userStorage.getItem("id");

//   const creatorUserId = useMemo(() => {
//     const flagged = users.find((user) =>
//       user.role === "admin" && (user.isOrgCreator || user.isCreator || user.isOwner)
//     );
//     if (flagged) return flagged.userId;

//     const admins = users.filter((user) => user.role === "admin");
//     if (admins.length === 0) return null;

//     return admins.reduce((earliest, user) => {
//       const earliestTime = new Date(earliest.addedAt).getTime();
//       const userTime = new Date(user.addedAt).getTime();
//       if (!Number.isFinite(userTime)) return earliest;
//       if (!Number.isFinite(earliestTime) || userTime < earliestTime) return user;
//       return earliest;
//     }).userId;
//   }, [users]);

//   const fetchUsers = useCallback(async () => {
//     setLoading(true);
//     try {
//       const res = await getOrgUsers();
//       // API shape: { statusCode, data: { success, users, total } }
//       const body = res?.data ?? res;
//       if (body?.success || res?.statusCode === 200) {
//         setUsers(body.users ?? []);
//       } else {
//         showError(body?.message || res?.message || "Failed to load users");
//       }
//     } catch (err: any) {
//       showError(err?.message || "Failed to load users");
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useEffect(() => { if (isOrgAdmin) fetchUsers(); }, [isOrgAdmin, fetchUsers]);

//   const handleRemove = async () => {
//     if (!removeTarget || removeTarget.userId === creatorUserId) return;
//     try {
//       const res = await removeOrgUser(removeTarget.userId);
//       // API shape: { statusCode, data: { success, ... } }
//       const body = res?.data ?? res;
//       if (body?.success || res?.statusCode === 200) {
//         showSuccess("User removed from organization.");
//         setRemoveTarget(null);
//         fetchUsers();
//       } else {
//         showError(body?.message || res?.message || "Failed to remove user");
//         setRemoveTarget(null);
//       }
//     } catch (err: any) {
//       showError(err?.message || "Failed to remove user");
//       setRemoveTarget(null);
//     }
//   };

//   const handleRoleChange = async (userId: string, currentRole: 'admin' | 'member') => {
//     const newRole: 'admin' | 'member' = currentRole === 'admin' ? 'member' : 'admin';
//     try {
//       const res = await changeOrgUserRole(userId, newRole);
//       // API shape: { statusCode, data: { success, ... } }
//       const body = res?.data ?? res;
//       if (body?.success || res?.statusCode === 200) {
//         showSuccess(`Role updated to "${newRole}".`);
//         fetchUsers();
//       } else {
//         showError(body?.message || res?.message || "Failed to update role");
//       }
//     } catch (err: any) {
//       showError(err?.message || "Failed to update role");
//     }
//   };

//   if (!cssLoaded) return <AppLoader />;
//   if (!isOrgAdmin) return null;

//   return (
//     <div style={{ minHeight: "100vh", background: "#f9fafb", padding: "32px 24px", fontFamily: "inherit" }}>

//       {/* Header */}
//       <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 12 }}>
//         <div>
//           <h1 style={{ fontSize: "1.4rem", fontWeight: 700, color: "#111827", margin: 0 }}>
//             {orgName || "Organization"} — Admin Panel
//           </h1>
//           <p style={{ color: "#6b7280", fontSize: "0.84rem", margin: "4px 0 0" }}>Manage organization members</p>
//         </div>
//         <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
//           <button type="button" className="btn-new" onClick={() => navigate("/mail/INBOX")} style={{ fontSize: "0.82rem" }}>
//             ← Go to Home Page
//           </button>
//           <button type="button" className="btn-new btn-new-bg" onClick={() => setAddModalOpen(true)} style={{ fontSize: "0.82rem" }}>
//             + Add User
//           </button>
//           <button type="button" className="btn-new" onClick={() => setCsvModalOpen(true)}
//             style={{ fontSize: "0.82rem", background: "#f0f9ff", color: "#0369a1", borderColor: "#bae6fd" }}>
//             ⬆ Import CSV
//           </button>
//         </div>
//       </div>

//       {/* Table */}
//       <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e5e7eb", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
//         {loading ? (
//           <div style={{ padding: 48, textAlign: "center", color: "#6b7280" }}>Loading members…</div>
//         ) : users.length === 0 ? (
//           <div style={{ padding: 48, textAlign: "center", color: "#6b7280" }}>No members yet. Add someone to get started.</div>
//         ) : (
//           <div style={{ overflowX: "auto" }}>
//             <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
//               <thead>
//                 <tr style={{ background: "#f9fafb", borderBottom: "1px solid #e5e7eb" }}>
//                   {["Username", "Email", "Role", "Status", "Onboarding", "Added", "Actions"].map(h => (
//                     <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#374151", whiteSpace: "nowrap" }}>{h}</th>
//                   ))}
//                 </tr>
//               </thead>
//               <tbody>
//                 {users.map(user => {
//                   const isSelf = user.userId === currentUserId;
//                   const isOrgCreator = user.userId === creatorUserId;
//                   return (
//                     <tr key={user.membershipId} style={{ borderBottom: "1px solid #f3f4f6", background: isSelf ? "#fafffe" : "transparent" }}>
//                       <td style={{ padding: "12px 16px", fontWeight: 500, color: "#111827" }}>
//                         {user.username || "—"}
//                         {isSelf && <span style={{ marginLeft: 6, fontSize: "0.7rem", color: "#6b7280", fontWeight: 400 }}>(you)</span>}
//                       </td>
//                       <td style={{ padding: "12px 16px", color: "#374151" }}>{user.email}</td>
//                       <td style={{ padding: "12px 16px" }}>
//                         <Badge color={user.role === "admin" ? "blue" : "gray"}>{user.role}</Badge>
//                       </td>
//                       <td style={{ padding: "12px 16px" }}>
//                         <Badge color={user.status === "active" ? "green" : "red"}>{user.status}</Badge>
//                       </td>
//                       <td style={{ padding: "12px 16px" }}>
//                         <Badge color={user.onboardingComplete ? "green" : "orange"}>
//                           {user.onboardingComplete ? "Complete" : "Pending"}
//                         </Badge>
//                       </td>
//                       <td style={{ padding: "12px 16px", color: "#6b7280", whiteSpace: "nowrap" }}>
//                         {new Date(user.addedAt).toLocaleDateString()}
//                       </td>
//                       <td style={{ padding: "12px 16px" }}>
//                         <div style={{ display: "flex", gap: 8 }}>
//                           <button type="button" className="btn-new"
//                             style={{ fontSize: "0.75rem", padding: "4px 10px" }}
//                             onClick={() => handleRoleChange(user.userId, user.role)}
//                             title={`Change to ${user.role === "admin" ? "member" : "admin"}`}>
//                             → {user.role === "admin" ? "Member" : "Admin"}
//                           </button>
//                           {!isOrgCreator && (
//                           <button type="button" className="btn-new"
//                             style={{ fontSize: "0.75rem", padding: "4px 10px", background: isSelf ? "#f3f4f6" : "#fee2e2", color: isSelf ? "#9ca3af" : "#b91c1c", borderColor: isSelf ? "#e5e7eb" : "#fca5a5", cursor: isSelf ? "not-allowed" : "pointer" }}
//                             disabled={isSelf}
//                             onClick={() => !isSelf && setRemoveTarget(user)}
//                             title={isSelf ? "You cannot remove yourself" : "Remove user"}>
//                             Remove
//                           </button>
//                           )}
//                         </div>
//                       </td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </div>

//       {/* Modals */}
//       <AddUserModal  isOpen={addModalOpen} onClose={() => setAddModalOpen(false)} onSuccess={fetchUsers} />
//       <CsvImportModal isOpen={csvModalOpen} onClose={() => setCsvModalOpen(false)} onSuccess={fetchUsers} />
//       <ConfirmRemoveModal
//         isOpen={!!removeTarget} email={removeTarget?.email ?? ""}
//         onConfirm={handleRemove} onCancel={() => setRemoveTarget(null)}
//       />
//     </div>
//   );
// };

// export default OrgAdminPanel;






import AppLoader from "@components/layout/AppLoader";
import BaseModal from "@components/ui/BaseModal";
import LoadingButton from "@components/ui/form/LoadingButton";
import Select2Wrapper from "@components/ui/form/Select2Wrapper";
import InteractiveIcon from "@components/ui/InteractiveIcon";
import { showError, showSuccess } from "@components/ui/toast/toastNotification";
import { useAuth } from "@context/AuthContext";
import { pageStyles, usePageStylesheet } from "@hooks/usePageStyleSheet";
import arrowPointingOutIconHover from "@images/arrows-pointing-out-icon-hover.svg";
import arrowPointingOutIcon from "@images/arrows-pointing-out-icon.svg";
import closeIconHover from "@images/close-icon-hover.svg";
import closeIcon from "@images/close-icon.svg";
import passwordHideIcon from "@images/password-hide-icon-16.svg";
import lockIconFocus from "@images/password-icon-16-blue.svg";
import lockIcon from "@images/password-icon-16.svg";
import passwordShowIcon from "@images/password-show-icon-16.svg";
import recommendedIconFocus from "@images/recommended-icon-16-blue.svg";
import recommendedIcon from "@images/recommended-icon-16.svg";
import serverIconFocus from "@images/server-icon-16-blue.svg";
import serverIcon from "@images/server-icon-16.svg";
import {
  addOrgUser,
  bulkAddOrgUsers,
  changeOrgUserRole,
  getOrgDefaults,
  getOrgUsers,
  removeOrgUser,
  type OrgDefaults,
  type OrgMember,
} from "@services/org/orgAdminService";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { userStorage } from '@utils/userStorage';

const ModalDragHeader = ({
  title,
  onClose,
  titleId,
}: {
  title: string;
  onClose: () => void;
  titleId?: string;
}) => (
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
    <h5 className="modal-title modal-title-center" id={titleId}>{title}</h5>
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
);

// ─── Shared style helpers ─────────────────────────────────────────────────────

const Badge = ({
  children,
  color,
}: {
  children: React.ReactNode;
  color: "blue" | "green" | "gray" | "red" | "orange";
}) => {
  return <span className={`org-badge org-badge--${color}`}>{children}</span>;
};

const SECURE_OPTIONS = [
  { label: "SSL / TLS (recommended)", value: "tls" },
  { label: "STARTTLS", value: "starttls" },
  { label: "None", value: "none" },
];

// ─── Add User Modal ───────────────────────────────────────────────────────────

interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ImapForm { imapHost: string; imapPort: string; imapSecureType: string; appPassword: string }
interface SmtpForm  { smtpHost: string; smtpPort: string; smtpSecureType: string; smtpUsername: string; smtpPassword: string }

const emptyImap = (): ImapForm => ({ imapHost: "", imapPort: "993",  imapSecureType: "tls", appPassword: "" });
const emptySmtp = (): SmtpForm  => ({ smtpHost: "", smtpPort: "465",  smtpSecureType: "tls", smtpUsername: "", smtpPassword: "" });

export const AddUserModal = ({ isOpen, onClose, onSuccess }: AddUserModalProps) => {
  const [email, setEmail]       = useState("");
  const [username, setUsername] = useState("");
  const [imap, setImap]         = useState<ImapForm>(emptyImap());
  const [smtp, setSmtp]         = useState<SmtpForm>(emptySmtp());
  const [loading, setLoading]   = useState(false);
  const [defaultsLoading, setDefaultsLoading] = useState(false);
  const [errors, setErrors]     = useState<Record<string, string>>({});
  const [showPwd, setShowPwd]   = useState(false);
  const [showSmtpPwd, setShowSmtpPwd] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // Fetch org defaults when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setDefaultsLoading(true);
    getOrgDefaults()
      .then((res: any) => {
        // Response shape: { statusCode, data: { success, imap, smtp } }
        const d: OrgDefaults | undefined = res?.data ?? res;
        if (d?.imap && d?.smtp) {
          setImap(prev => ({
            ...prev,
            imapHost:       d.imap.imapHost       ?? prev.imapHost,
            imapPort:       String(d.imap.imapPort ?? prev.imapPort),
            imapSecureType: d.imap.imapSecureType  ?? prev.imapSecureType,
          }));
          setSmtp(prev => ({
            ...prev,
            smtpHost:       d.smtp.smtpHost        ?? prev.smtpHost,
            smtpPort:       String(d.smtp.smtpPort  ?? prev.smtpPort),
            smtpSecureType: d.smtp.smtpSecureType   ?? prev.smtpSecureType,
          }));
        }
      })
      .finally(() => setDefaultsLoading(false));
  }, [isOpen]);

  const reset = () => {
    setEmail(""); setUsername(""); setImap(emptyImap()); setSmtp(emptySmtp());
    setErrors({}); setShowPwd(false); setShowSmtpPwd(false);
  };

  const handleClose = () => { reset(); onClose(); };

  // Did the admin fill in IMAP or SMTP? (determines if we include the blocks)
  const hasImapData = imap.appPassword.trim() || imap.imapHost.trim();
  const hasSmtpData = smtp.smtpPassword.trim() || smtp.smtpHost.trim();
  // Blank SMTP password means "same as IMAP password"
  const smtpPassword = smtp.smtpPassword.trim() || imap.appPassword.trim();

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Invalid email";
    if (hasImapData) {
      if (!imap.imapHost.trim()) e.imapHost = "IMAP host is required when providing credentials";
      if (!imap.appPassword.trim()) e.appPassword = "App password is required";
    }
    if (hasSmtpData) {
      if (!smtp.smtpHost.trim()) e.smtpHost = "SMTP host is required when providing credentials";
      if (!smtpPassword) e.smtpPassword = "SMTP password is required";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const payload: any = {
        email: email.trim(),
        username: username.trim() || undefined,
      };

      // Include imap/smtp only when the admin provided credentials
      if (hasImapData && imap.appPassword.trim()) {
        payload.imap = {
          imapHost:       imap.imapHost.trim(),
          imapPort:       Number(imap.imapPort) || 993,
          imapSecureType: imap.imapSecureType,
          appPassword:    imap.appPassword.trim(),
        };
      }
      if (hasSmtpData && smtpPassword) {
        payload.smtp = {
          smtpHost:       smtp.smtpHost.trim(),
          smtpPort:       Number(smtp.smtpPort) || 465,
          smtpSecureType: smtp.smtpSecureType,
          smtpUsername:   smtp.smtpUsername.trim() || email.trim(),
          smtpPassword,
        };
      }

      const res = await addOrgUser(payload);
      // API shape: { statusCode, data: { success, ... } }
      const body = res?.data ?? res;
      if (body?.success || res?.statusCode === 200 || res?.statusCode === 201) {
        const preConfigured = !!(payload.imap && payload.smtp);
        showSuccess(preConfigured
          ? "User added. Mailbox pre-configured — they can sign in directly."
          : "User added. Welcome email sent — they'll set up their mailbox on first sign-in.");
        reset();
        onSuccess();
        onClose();
      } else if (res?.statusCode === 409) {
        showError("This user is already a member.");
      } else {
        showError(body?.message || body?.error || res?.message || "Failed to add user");
      }
    } catch (err: any) {
      showError(err?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <BaseModal
      isOpen
      onClose={handleClose}
      zIndex={1055}
      closeOnBackdrop
      closeOnEsc
      draggable
      showBackdrop
      dragHandleSelector=".drag-handle"
      width="min(100vw, 640px)"
      maxWidth="95vw"
    >
      <div className="admin-group-rule-modal admin-rule-form-modal org-add-user-modal">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <ModalDragHeader title="Add User" onClose={handleClose} />
            <div className="modal-body admin-rule-form">
              <form onSubmit={handleSubmit}>
                {/* START:: Email input */}
                <div className="form-group form-row admin-rule-form-field">
                  <label className="control-label required" htmlFor="add-user-email">
                    Email
                  </label>
                  <input
                    id="add-user-email"
                    type="email"
                    className={`form-control${errors.email ? " is-invalid" : ""}`}
                    placeholder="alice@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrors((p) => ({ ...p, email: "" }));
                    }}
                  />
                  {errors.email && <p className="invalid-feedback d-block">{errors.email}</p>}
                </div>
                {/* END:: Email input */}

                {/* START:: Username input */}
                <div className="form-group form-row admin-rule-form-field">
                  <label className="control-label" htmlFor="add-user-username">
                    Username
                  </label>
                  <input
                    id="add-user-username"
                    type="text"
                    className="form-control"
                    placeholder="alice"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
                {/* END:: Username input */}

                {defaultsLoading && <p className="admin-rule-form-status">Loading defaults…</p>}

                {/* START:: IMAP password input */}
                <div className="form-group form-row admin-rule-form-field">
                  <label className="control-label" htmlFor="add-user-imap-password">
                    IMAP Password
                  </label>
                  <div className="input-group2 icon-right2 password-show-hide">
                    <div className="input-control">
                      <div className="input-icon-add">
                        <input
                          id="add-user-imap-password"
                          type={showPwd ? "text" : "password"}
                          className={`form-control${errors.appPassword ? " is-invalid" : ""}`}
                          placeholder="imap-app-password"
                          value={imap.appPassword}
                          onChange={(e) => {
                            setImap((p) => ({ ...p, appPassword: e.target.value }));
                            setErrors((p) => ({ ...p, appPassword: "" }));
                          }}
                          onFocus={() => setFocusedField("add-user-imap-password")}
                          onBlur={() => setFocusedField(null)}
                        />
                        <img
                          src={focusedField === "add-user-imap-password" ? lockIconFocus : lockIcon}
                          alt=""
                          className="input-icon-1"
                        />
                        <img
                          src={showPwd ? passwordShowIcon : passwordHideIcon}
                          alt={showPwd ? "Hide password" : "Show password"}
                          className="input-icon-2"
                          onClick={() => setShowPwd((v) => !v)}
                        />
                      </div>
                    </div>
                  </div>
                  {errors.appPassword && <p className="invalid-feedback d-block">{errors.appPassword}</p>}
                </div>
                {/* END:: IMAP password input */}

                {/* START:: IMAP server and port */}
                <div className="org-server-row">
                  {/* START:: IMAP server input */}
                  <div className="form-group form-row admin-rule-form-field org-server-host">
                    <label className="control-label" htmlFor="add-user-imap-host">
                      IMAP Server
                    </label>
                    <div className="input-control">
                      <div className="input-icon-add">
                        <input
                          id="add-user-imap-host"
                          type="text"
                          className={`form-control${errors.imapHost ? " is-invalid" : ""}`}
                          placeholder="IMAP Server"
                          value={imap.imapHost}
                          onChange={(e) => {
                            setImap((p) => ({ ...p, imapHost: e.target.value }));
                            setErrors((p) => ({ ...p, imapHost: "" }));
                          }}
                          onFocus={() => setFocusedField("add-user-imap-host")}
                          onBlur={() => setFocusedField(null)}
                        />
                        <img
                          src={focusedField === "add-user-imap-host" ? serverIconFocus : serverIcon}
                          alt=""
                          className="input-icon-1"
                        />
                      </div>
                    </div>
                    {errors.imapHost && <p className="invalid-feedback d-block">{errors.imapHost}</p>}
                  </div>
                  {/* END:: IMAP server input */}
                  {/* START:: IMAP port input */}
                  <div className="form-group form-row admin-rule-form-field org-server-port">
                    <label className="control-label" htmlFor="add-user-imap-port">
                      Port
                    </label>
                    <input
                      id="add-user-imap-port"
                      type="number"
                      className="form-control"
                      placeholder="993"
                      value={imap.imapPort}
                      onChange={(e) => setImap((p) => ({ ...p, imapPort: e.target.value }))}
                    />
                  </div>
                  {/* END:: IMAP port input */}
                </div>
                {/* END:: IMAP server and port */}

                {/* START:: IMAP security dropdown */}
                <div className="form-group form-row select2-profile admin-rule-form-field">
                  <label className="control-label">Security Type</label>
                  <div
                    className="input-control"
                    onFocus={() => setFocusedField("add-user-imap-security")}
                    onBlur={() => setFocusedField(null)}
                  >
                    <div className="input-icon-add">
                      <img
                        src={
                          focusedField === "add-user-imap-security" ? recommendedIconFocus : recommendedIcon
                        }
                        alt=""
                        width={16}
                        height={16}
                        className="input-icon-1"
                      />
                      <Select2Wrapper
                        value={imap.imapSecureType || null}
                        onChange={(value: string | null) => setImap((p) => ({ ...p, imapSecureType: value ?? '' }))}
                        options={SECURE_OPTIONS}
                        isMulti={false}
                        isModal={true}
                      />
                    </div>
                  </div>
                </div>
                {/* END:: IMAP security dropdown */}

                {/* START:: SMTP password input */}
                <div className="form-group form-row admin-rule-form-field">
                  <label className="control-label" htmlFor="add-user-smtp-password">
                    SMTP Password
                  </label>
                  <div className="input-group2 icon-right2 password-show-hide">
                    <div className="input-control">
                      <div className="input-icon-add">
                        <input
                          id="add-user-smtp-password"
                          type={showSmtpPwd ? "text" : "password"}
                          className={`form-control${errors.smtpPassword ? " is-invalid" : ""}`}
                          placeholder="smtp-password"
                          value={smtp.smtpPassword}
                          onChange={(e) => {
                            setSmtp((p) => ({ ...p, smtpPassword: e.target.value }));
                            setErrors((p) => ({ ...p, smtpPassword: "" }));
                          }}
                          onFocus={() => setFocusedField("add-user-smtp-password")}
                          onBlur={() => setFocusedField(null)}
                        />
                        <img
                          src={focusedField === "add-user-smtp-password" ? lockIconFocus : lockIcon}
                          alt=""
                          className="input-icon-1"
                        />
                        <img
                          src={showSmtpPwd ? passwordShowIcon : passwordHideIcon}
                          alt={showSmtpPwd ? "Hide password" : "Show password"}
                          className="input-icon-2"
                          onClick={() => setShowSmtpPwd((v) => !v)}
                        />
                      </div>
                    </div>
                  </div>
                  <p className="org-field-hint">Leave blank if same as IMAP Password</p>
                  {errors.smtpPassword && <p className="invalid-feedback d-block">{errors.smtpPassword}</p>}
                </div>
                {/* END:: SMTP password input */}

                {/* START:: SMTP server and port */}
                <div className="org-server-row">
                  {/* START:: SMTP server input */}
                  <div className="form-group form-row admin-rule-form-field org-server-host">
                    <label className="control-label" htmlFor="add-user-smtp-host">
                      SMTP Server
                    </label>
                    <div className="input-control">
                      <div className="input-icon-add">
                        <input
                          id="add-user-smtp-host"
                          type="text"
                          className={`form-control${errors.smtpHost ? " is-invalid" : ""}`}
                          placeholder="SMTP Server"
                          value={smtp.smtpHost}
                          onChange={(e) => {
                            setSmtp((p) => ({ ...p, smtpHost: e.target.value }));
                            setErrors((p) => ({ ...p, smtpHost: "" }));
                          }}
                          onFocus={() => setFocusedField("add-user-smtp-host")}
                          onBlur={() => setFocusedField(null)}
                        />
                        <img
                          src={focusedField === "add-user-smtp-host" ? serverIconFocus : serverIcon}
                          alt=""
                          className="input-icon-1"
                        />
                      </div>
                    </div>
                    {errors.smtpHost && <p className="invalid-feedback d-block">{errors.smtpHost}</p>}
                  </div>
                  {/* END:: SMTP server input */}
                  {/* START:: SMTP port input */}
                  <div className="form-group form-row admin-rule-form-field org-server-port">
                    <label className="control-label" htmlFor="add-user-smtp-port">
                      Port
                    </label>
                    <input
                      id="add-user-smtp-port"
                      type="number"
                      className="form-control"
                      placeholder="465"
                      value={smtp.smtpPort}
                      onChange={(e) => setSmtp((p) => ({ ...p, smtpPort: e.target.value }))}
                    />
                  </div>
                  {/* END:: SMTP port input */}
                </div>
                {/* END:: SMTP server and port */}

                {/* START:: SMTP security dropdown */}
                <div className="form-group form-row select2-profile admin-rule-form-field">
                  <label className="control-label">Security Type</label>
                  <div
                    className="input-control"
                    onFocus={() => setFocusedField("add-user-smtp-security")}
                    onBlur={() => setFocusedField(null)}
                  >
                    <div className="input-icon-add">
                      <img
                        src={
                          focusedField === "add-user-smtp-security" ? recommendedIconFocus : recommendedIcon
                        }
                        alt=""
                        width={16}
                        height={16}
                        className="input-icon-1"
                      />
                      <Select2Wrapper
                        value={smtp.smtpSecureType || null}
                        onChange={(value: string | null) => setSmtp((p) => ({ ...p, smtpSecureType: value ?? '' }))}
                        options={SECURE_OPTIONS}
                        isMulti={false}
                        isModal={true}
                      />
                    </div>
                  </div>
                </div>
                {/* END:: SMTP security dropdown */}

                <div className="admin-rule-form-footer">
                  <button type="button" className="btn-new" onClick={handleClose}>
                    Cancel
                  </button>
                  <div className="admin-rule-form-footer-end">
                    <button type="submit" className="btn-new btn-new-bg" disabled={loading}>
                      {loading ? "Adding…" : "Add User"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </BaseModal>
  );
};

// ─── CSV Import Modal ─────────────────────────────────────────────────────────

interface CsvModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface BulkResult {
  added: Array<{ email: string; username: string; existing: boolean }>;
  failed: Array<{ email: string; reason?: string }>;
  message: string;
}

interface SharedServerForm {
  imapHost: string; imapPort: string; imapSecureType: string;
  smtpHost: string; smtpPort: string; smtpSecureType: string;
}

const emptyShared = (): SharedServerForm => ({
  imapHost: "", imapPort: "993", imapSecureType: "tls",
  smtpHost: "", smtpPort: "465", smtpSecureType: "tls",
});

const SAMPLE_USERS_CSV = [
  "email,username,appPassword,smtpPassword",
  "alice@acme.com,alice,alice_imap_pass,alice_smtp_pass",
  "bob@acme.com,bob,bob_imap_pass,bob_smtp_pass",
  "charlie@acme.com,,,",
].join("\n");

const SAMPLE_CSV_MAX_BYTES = 10 * 1024 * 1024;

const downloadSampleCsv = () => {
  const url = URL.createObjectURL(new Blob([SAMPLE_USERS_CSV], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "sample-users.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const CsvImportModal = ({ isOpen, onClose, onSuccess }: CsvModalProps) => {
  const [file, setFile]         = useState<File | null>(null);
  const [shared, setShared]     = useState<SharedServerForm>(emptyShared());
  const [loading, setLoading]   = useState(false);
  const [result, setResult]     = useState<BulkResult | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [defaultsLoading, setDefaultsLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Fetch org defaults when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setDefaultsLoading(true);
    getOrgDefaults()
      .then((res: any) => {
        // Response shape: { statusCode, data: { success, imap, smtp } }
        const d: OrgDefaults | undefined = res?.data ?? res;
        if (d?.imap && d?.smtp) {
          setShared(prev => ({
            ...prev,
            imapHost:       d.imap.imapHost       ?? prev.imapHost,
            imapPort:       String(d.imap.imapPort  ?? prev.imapPort),
            imapSecureType: d.imap.imapSecureType  ?? prev.imapSecureType,
            smtpHost:       d.smtp.smtpHost        ?? prev.smtpHost,
            smtpPort:       String(d.smtp.smtpPort  ?? prev.smtpPort),
            smtpSecureType: d.smtp.smtpSecureType  ?? prev.smtpSecureType,
          }));
        }
      })
      .finally(() => setDefaultsLoading(false));
  }, [isOpen]);

  const reset = () => {
    setFile(null); setResult(null); setShared(emptyShared());
    if (fileRef.current) fileRef.current.value = "";
  };
  const handleClose = () => { reset(); onClose(); };

  const hasSharedServers = shared.imapHost.trim() || shared.smtpHost.trim();

  const handleFileChange = (next: File | null) => {
    if (next && next.size > SAMPLE_CSV_MAX_BYTES) {
      showError("CSV file must be 10MB or smaller");
      if (fileRef.current) fileRef.current.value = "";
      setFile(null);
      return;
    }
    setFile(next);
  };

  const handleUpload = async () => {
    if (!file) { showError("Please select a CSV file"); return; }
    if (file.size > SAMPLE_CSV_MAX_BYTES) { showError("CSV file must be 10MB or smaller"); return; }
    setLoading(true);
    try {
      const sharedPayload = hasSharedServers ? {
        imapHost:       shared.imapHost.trim(),
        imapPort:       Number(shared.imapPort) || 993,
        imapSecureType: shared.imapSecureType,
        smtpHost:       shared.smtpHost.trim(),
        smtpPort:       Number(shared.smtpPort) || 465,
        smtpSecureType: shared.smtpSecureType,
      } : undefined;

      const res = await bulkAddOrgUsers(file, sharedPayload);
      // API shape: { statusCode, data: { success, added, failed, message } }
      const body = res?.data ?? res;
      if (body?.success || res?.statusCode === 200) {
        setResult({ added: body.added ?? [], failed: body.failed ?? [], message: body.message ?? "" });
        onSuccess();
      } else {
        showError(body?.message || res?.message || "Bulk import failed");
      }
    } catch (err: any) {
      showError(err?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;
   
  return (
    <BaseModal
      isOpen
      onClose={handleClose}
      zIndex={1055}
      closeOnBackdrop
      closeOnEsc
      draggable
      showBackdrop
      dragHandleSelector=".drag-handle"
      width="min(100vw, 640px)"
      maxWidth="95vw"
    >
      <div className="admin-group-rule-modal admin-rule-form-modal org-import-users-modal">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <ModalDragHeader title="Import Users" onClose={handleClose} />
            <div className="modal-body admin-rule-form">
              <div>
                {!result ? (
                  <>
                    {defaultsLoading && <p className="admin-rule-form-status">Loading defaults…</p>}

                    {/* START:: IMAP server and port */}
                    <div className="org-server-row">
                      {/* START:: IMAP server input */}
                      <div className="form-group form-row admin-rule-form-field org-server-host">
                        <label className="control-label" htmlFor="csv-imap-host">
                          IMAP Server
                        </label>
                        <div className="input-control">
                          <div className="input-icon-add">
                            <input
                              id="csv-imap-host"
                              type="text"
                              className="form-control"
                              placeholder="IMAP Server"
                              value={shared.imapHost}
                              onChange={(e) => setShared((p) => ({ ...p, imapHost: e.target.value }))}
                              onFocus={() => setFocusedField("csv-imap-host")}
                              onBlur={() => setFocusedField(null)}
                            />
                            <img
                              src={focusedField === "csv-imap-host" ? serverIconFocus : serverIcon}
                              alt=""
                              className="input-icon-1"
                            />
                          </div>
                        </div>
                      </div>
                      {/* END:: IMAP server input */}
                      {/* START:: IMAP port input */}
                      <div className="form-group form-row admin-rule-form-field org-server-port">
                        <label className="control-label" htmlFor="csv-imap-port">
                          Port
                        </label>
                        <input
                          id="csv-imap-port"
                          type="number"
                          className="form-control"
                          placeholder="993"
                          value={shared.imapPort}
                          onChange={(e) => setShared((p) => ({ ...p, imapPort: e.target.value }))}
                        />
                      </div>
                      {/* END:: IMAP port input */}
                    </div>
                    {/* END:: IMAP server and port */}

                    {/* START:: IMAP security dropdown */}
                    <div className="form-group form-row select2-profile admin-rule-form-field">
                      <label className="control-label">IMAP Security</label>
                      <div
                        className="input-control"
                        onFocus={() => setFocusedField("csv-imap-security")}
                        onBlur={() => setFocusedField(null)}
                      >
                        <div className="input-icon-add">
                          <img
                            src={
                              focusedField === "csv-imap-security" ? recommendedIconFocus : recommendedIcon
                            }
                            alt=""
                            width={16}
                            height={16}
                            className="input-icon-1"
                          />
                          <Select2Wrapper
                            value={shared.imapSecureType || null}
                            onChange={(value: string | null) => setShared((p) => ({ ...p, imapSecureType: value ?? '' }))}
                            options={SECURE_OPTIONS}
                            isMulti={false}
                            isModal={true}
                          />
                        </div>
                      </div>
                    </div>
                    {/* END:: IMAP security dropdown */}

                    {/* START:: SMTP server and port */}
                    <div className="org-server-row">
                      {/* START:: SMTP server input */}
                      <div className="form-group form-row admin-rule-form-field org-server-host">
                        <label className="control-label" htmlFor="csv-smtp-host">
                          SMTP Server
                        </label>
                        <div className="input-control">
                          <div className="input-icon-add">
                            <input
                              id="csv-smtp-host"
                              type="text"
                              className="form-control"
                              placeholder="SMTP Server"
                              value={shared.smtpHost}
                              onChange={(e) => setShared((p) => ({ ...p, smtpHost: e.target.value }))}
                              onFocus={() => setFocusedField("csv-smtp-host")}
                              onBlur={() => setFocusedField(null)}
                            />
                            <img
                              src={focusedField === "csv-smtp-host" ? serverIconFocus : serverIcon}
                              alt=""
                              className="input-icon-1"
                            />
                          </div>
                        </div>
                      </div>
                      {/* END:: SMTP server input */}
                      {/* START:: SMTP port input */}
                      <div className="form-group form-row admin-rule-form-field org-server-port">
                        <label className="control-label" htmlFor="csv-smtp-port">
                          Port
                        </label>
                        <input
                          id="csv-smtp-port"
                          type="number"
                          className="form-control"
                          placeholder="465"
                          value={shared.smtpPort}
                          onChange={(e) => setShared((p) => ({ ...p, smtpPort: e.target.value }))}
                        />
                      </div>
                      {/* END:: SMTP port input */}
                    </div>
                    {/* END:: SMTP server and port */}

                    {/* START:: SMTP security dropdown */}
                    <div className="form-group form-row select2-profile admin-rule-form-field">
                      <label className="control-label">SMTP Security</label>
                      <div
                        className="input-control"
                        onFocus={() => setFocusedField("csv-smtp-security")}
                        onBlur={() => setFocusedField(null)}
                      >
                        <div className="input-icon-add">
                          <img
                            src={
                              focusedField === "csv-smtp-security" ? recommendedIconFocus : recommendedIcon
                            }
                            alt=""
                            width={16}
                            height={16}
                            className="input-icon-1"
                          />
                          <Select2Wrapper
                            value={shared.smtpSecureType || null}
                            onChange={(value: string | null) => setShared((p) => ({ ...p, smtpSecureType: value ?? '' }))}
                            options={SECURE_OPTIONS}
                            isMulti={false}
                            isModal={true}
                          />
                        </div>
                      </div>
                    </div>
                    {/* END:: SMTP security dropdown */}

                    {/* START:: CSV file input */}
                    <div className="org-csv">
                      <div className="org-csv-head">
                        <label className="org-csv-label" htmlFor="csv-import-file">
                          Import file<span className="org-csv-required">*</span>
                        </label>
                        <span className="org-csv-hint">CSV — max 10MB</span>
                      </div>
                      <div className="org-csv-drop">
                        <input
                          id="csv-import-file"
                          ref={fileRef}
                          type="file"
                          accept=".csv,text/csv"
                          className="org-csv-file-input"
                          onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                        />
                      </div>
                      <button type="button" className="org-csv-sample" onClick={downloadSampleCsv}>
                        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                          <path
                            d="M10 12.083V3.75M10 12.083c-.583 0-1.674-1.662-2.083-2.083M10 12.083c.584 0 1.674-1.662 2.083-2.083"
                            stroke="currentColor"
                            strokeWidth="1.25"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M16.667 13.75c0 2.068-.432 2.5-2.5 2.5H5.833c-2.068 0-2.5-.432-2.5-2.5"
                            stroke="currentColor"
                            strokeWidth="1.25"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        Download sample file
                      </button>
                    </div>
                    {/* END:: CSV file input */}
                  </>
                ) : (
                  /* ── Results summary ── */
                  <div className="org-import-result">
                    <p className="org-import-result-message">{result.message}</p>
                    {result.added.length > 0 && (
                      <div className="mb-3">
                        <p className="org-import-result-title is-added">
                          ✓ Added: {result.added.length} users
                        </p>
                        <ul className="org-import-result-list">
                          {result.added.map((u) => (
                            <li key={u.email}>
                              {u.email}
                              {u.username ? ` (${u.username})` : ""}
                              {u.existing && (
                                <span className="org-import-result-note">— already existed</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {result.failed.length > 0 && (
                      <div>
                        <p className="org-import-result-title is-failed">✗ Failed: {result.failed.length}</p>
                        <ul className="org-import-result-list">
                          {result.failed.map((f, i) => (
                            <li key={i}>
                              {f.email}
                              {f.reason && <span className="org-import-result-note"> — {f.reason}</span>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="admin-rule-form-footer">
                  <button type="button" className="btn-new" onClick={handleClose}>
                    {result ? "Close" : "Cancel"}
                  </button>
                  <div className="admin-rule-form-footer-end">
                    {!result && (
                      <LoadingButton
                        onClick={handleUpload}
                        loading={loading}
                        disabled={!loading && !file}
                      >
                        Upload &amp; Import
                      </LoadingButton>
                    )}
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

// ─── Confirm Remove Modal ─────────────────────────────────────────────────────

const ConfirmRemoveModal = ({ isOpen, email, onConfirm, onCancel }: {
  isOpen: boolean; email: string; onConfirm: () => void; onCancel: () => void;
}) => {
  if (!isOpen) return null;
  return (
    <BaseModal
      isOpen
      onClose={onCancel}
      zIndex={1055}
      closeOnBackdrop
      closeOnEsc
      draggable
      showBackdrop
      dragHandleSelector=".drag-handle"
      width="min(100vw, 400px)"
      maxWidth="95vw"
    >
      <div className="modal-center-draggable org-remove-user-modal">
        <div className="modal-dialog modal-dialog-centered m-0">
          <div className="modal-content">
            <ModalDragHeader title="Remove User" onClose={onCancel} />
            <div className="modal-body">
              <p>Are you sure you want to remove <strong>{email}</strong> from this organization?</p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-new" onClick={onCancel}>Cancel</button>
              <button type="button" className="btn-new org-btn-danger" onClick={onConfirm}>Remove</button>
            </div>
          </div>
        </div>
      </div>
    </BaseModal>
  );
};

// ─── Main Admin Panel ─────────────────────────────────────────────────────────

const OrgAdminPanel = () => {
  const navigate = useNavigate();
  const { isOrgAdmin, orgName, token } = useAuth();
  const cssLoaded = usePageStylesheet([pageStyles.headerCss, pageStyles.customCss]);

  const [users, setUsers]               = useState<OrgMember[]>([]);
  const [loading, setLoading]           = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<OrgMember | null>(null);

  // Guard: only org admins can access this panel
  useEffect(() => {
    if (!token) { navigate("/login", { replace: true }); return; }
    if (!isOrgAdmin) { navigate("/mail/INBOX", { replace: true }); }
  }, [isOrgAdmin, token, navigate]);

  const currentUserId = userStorage.getItem("id");

  const creatorUserId = useMemo(() => {
    const flagged = users.find((user) =>
      user.role === "admin" && (user.isOrgCreator || user.isCreator || user.isOwner)
    );
    if (flagged) return flagged.userId;

    const admins = users.filter((user) => user.role === "admin");
    if (admins.length === 0) return null;

    return admins.reduce((earliest, user) => {
      const earliestTime = new Date(earliest.addedAt).getTime();
      const userTime = new Date(user.addedAt).getTime();
      if (!Number.isFinite(userTime)) return earliest;
      if (!Number.isFinite(earliestTime) || userTime < earliestTime) return user;
      return earliest;
    }).userId;
  }, [users]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getOrgUsers();
      // API shape: { statusCode, data: { success, users, total } }
      const body = res?.data ?? res;
      if (body?.success || res?.statusCode === 200) {
        setUsers(body.users ?? []);
      } else {
        showError(body?.message || res?.message || "Failed to load users");
      }
    } catch (err: any) {
      showError(err?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (isOrgAdmin) fetchUsers(); }, [isOrgAdmin, fetchUsers]);

  const handleRemove = async () => {
    if (!removeTarget || removeTarget.userId === creatorUserId) return;
    try {
      const res = await removeOrgUser(removeTarget.userId);
      // API shape: { statusCode, data: { success, ... } }
      const body = res?.data ?? res;
      if (body?.success || res?.statusCode === 200) {
        showSuccess("User removed from organization.");
        setRemoveTarget(null);
        fetchUsers();
      } else {
        showError(body?.message || res?.message || "Failed to remove user");
        setRemoveTarget(null);
      }
    } catch (err: any) {
      showError(err?.message || "Failed to remove user");
      setRemoveTarget(null);
    }
  };

  const handleRoleChange = async (userId: string, currentRole: 'admin' | 'member') => {
    const newRole: 'admin' | 'member' = currentRole === 'admin' ? 'member' : 'admin';
    try {
      const res = await changeOrgUserRole(userId, newRole);
      // API shape: { statusCode, data: { success, ... } }
      const body = res?.data ?? res;
      if (body?.success || res?.statusCode === 200) {
        showSuccess(`Role updated to "${newRole}".`);
        fetchUsers();
      } else {
        showError(body?.message || res?.message || "Failed to update role");
      }
    } catch (err: any) {
      showError(err?.message || "Failed to update role");
    }
  };

  if (!cssLoaded) return <AppLoader />;
  if (!isOrgAdmin) return null;

  return (
    <div className="org-admin-page">

      {/* Header */}
      <div className="org-admin-header">
        <div>
          <h1 className="org-admin-title">{orgName || "Organization"} — Admin Panel</h1>
          <p className="org-admin-subtitle">Manage organization members</p>
        </div>
        <div className="org-admin-actions">
          <button type="button" className="btn-new" onClick={() => navigate("/mail/INBOX")}>
            ← Go to Home Page
          </button>
          <button type="button" className="btn-new btn-new-bg" onClick={() => setAddModalOpen(true)}>
            + Add User
          </button>
          <button type="button" className="btn-new org-btn-import" onClick={() => setCsvModalOpen(true)}>
            ⬆ Import CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="org-admin-card">
        {loading ? (
          <div className="org-admin-empty">Loading members…</div>
        ) : users.length === 0 ? (
          <div className="org-admin-empty">No members yet. Add someone to get started.</div>
        ) : (
          <div className="org-admin-table-scroll">
            <table className="admin-table org-admin-table">
              <thead>
                <tr>
                  {["Username", "Email", "Role", "Status", "Onboarding", "Added", "Actions"].map(h => (
                    <th key={h}><span className="admin-table-head-label">{h}</span></th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(user => {
                  const isSelf = user.userId === currentUserId;
                  const isOrgCreator = user.userId === creatorUserId;
                  return (
                    <tr key={user.membershipId} className={isSelf ? "is-self" : undefined}>
                      <td>
                        {user.username || "—"}
                        {isSelf && <span className="org-admin-you">(you)</span>}
                      </td>
                      <td>{user.email}</td>
                      <td>
                        <Badge color={user.role === "admin" ? "blue" : "gray"}>{user.role}</Badge>
                      </td>
                      <td>
                        <Badge color={user.status === "active" ? "green" : "red"}>{user.status}</Badge>
                      </td>
                      <td>
                        <Badge color={user.onboardingComplete ? "green" : "orange"}>
                          {user.onboardingComplete ? "Complete" : "Pending"}
                        </Badge>
                      </td>
                      <td className="org-admin-date">{new Date(user.addedAt).toLocaleDateString()}</td>
                      <td className="org-admin-row-actions">
                        <div className="org-admin-row-buttons">
                          <button type="button" className="btn-new org-btn-small"
                            onClick={() => handleRoleChange(user.userId, user.role)}
                            title={`Change to ${user.role === "admin" ? "member" : "admin"}`}>
                            → {user.role === "admin" ? "Member" : "Admin"}
                          </button>
                          {!isOrgCreator && (
                            <button type="button" className="btn-new org-btn-small org-btn-danger"
                              disabled={isSelf}
                              onClick={() => !isSelf && setRemoveTarget(user)}
                              title={isSelf ? "You cannot remove yourself" : "Remove user"}>
                              Remove
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <AddUserModal  isOpen={addModalOpen} onClose={() => setAddModalOpen(false)} onSuccess={fetchUsers} />
      <CsvImportModal isOpen={csvModalOpen} onClose={() => setCsvModalOpen(false)} onSuccess={fetchUsers} />
      <ConfirmRemoveModal
        isOpen={!!removeTarget} email={removeTarget?.email ?? ""}
        onConfirm={handleRemove} onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
};

export default OrgAdminPanel;