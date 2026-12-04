import { deleteData, getData, patchData, postData } from '../apiService';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface OrgMember {
  membershipId: string;
  userId: string;
  username: string;
  email: string;
  role: 'admin' | 'member';
  status: 'active' | 'disabled';
  onboardingComplete: boolean;
  addedAt: string;
  isOrgCreator?: boolean;
  isCreator?: boolean;
  isOwner?: boolean;
}

export interface OrgUsersResponse {
  success: boolean;
  total: number;
  users: OrgMember[];
}

/** Returned by GET /org/admin/defaults — host/port only, no passwords */
export interface OrgDefaults {
  imap: { imapHost: string; imapPort: number; imapSecureType: string };
  smtp: { smtpHost: string; smtpPort: number; smtpSecureType: string };
}

export interface ImapConfig {
  imapHost: string;
  imapPort: number;
  imapSecureType: string;
  appPassword: string;
}

export interface SmtpConfig {
  smtpHost: string;
  smtpPort: number;
  smtpSecureType: string;
  smtpUsername: string;
  smtpPassword: string;
}

export interface AddUserPayload {
  email: string;
  username?: string;
  /** Optional — if provided, onboardingComplete = true in DB */
  imap?: ImapConfig;
  /** Optional — if provided, onboardingComplete = true in DB */
  smtp?: SmtpConfig;
}

export interface BulkAddResult {
  email: string;
  username: string;
  existing: boolean;
}

export interface BulkAddResponse {
  success: boolean;
  message: string;
  added: BulkAddResult[];
  failed: Array<{ email: string; reason: string }>;
}

export interface BulkImapSmtp {
  imapHost: string;
  imapPort: number;
  imapSecureType: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecureType: string;
}

// ─── API Calls ────────────────────────────────────────────────────────────────

/** GET /org/admin/defaults — pre-fill host/port from admin's own account */
export async function getOrgDefaults(): Promise<any> {
  try {
    return await getData('org/admin/defaults');
  } catch (error: any) {
    return error;
  }
}

/** GET /org/admin/users */
export async function getOrgUsers(): Promise<any> {
  try {
    return await getData('org/admin/users');
  } catch (error: any) {
    return error;
  }
}

/** POST /org/admin/users — email required; imap/smtp optional */
export async function addOrgUser(payload: AddUserPayload): Promise<any> {
  try {
    return await postData('org/admin/users', payload);
  } catch (error: any) {
    return error;
  }
}

/**
 * POST /org/admin/users/bulk — multipart/form-data
 *
 * Text fields: imapHost, imapPort, imapSecureType, smtpHost, smtpPort, smtpSecureType
 * File field:  csv  (columns: email, username, appPassword, smtpPassword)
 */
export async function bulkAddOrgUsers(
  file: File,
  shared?: BulkImapSmtp
): Promise<any> {
  try {
    const formData = new FormData();
    formData.append('csv', file);

    if (shared) {
      formData.append('imapHost', shared.imapHost);
      formData.append('imapPort', String(shared.imapPort));
      formData.append('imapSecureType', shared.imapSecureType);
      formData.append('smtpHost', shared.smtpHost);
      formData.append('smtpPort', String(shared.smtpPort));
      formData.append('smtpSecureType', shared.smtpSecureType);
    }

    return await postData('org/admin/users/bulk', formData);
  } catch (error: any) {
    return error;
  }
}

/** DELETE /org/admin/users/:userId */
export async function removeOrgUser(userId: string): Promise<any> {
  try {
    return await deleteData(`org/admin/users/${userId}`, {});
  } catch (error: any) {
    return error;
  }
}

/** PATCH /org/admin/users/:userId/role */
export async function changeOrgUserRole(
  userId: string,
  role: 'admin' | 'member'
): Promise<any> {
  try {
    return await patchData(`org/admin/users/${userId}/role`, { role });
  } catch (error: any) {
    return error;
  }
}
