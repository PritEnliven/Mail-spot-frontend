import { getData, postData } from '../apiService';
import type { RegisterPayload } from '../register/registerService';

// ─── Register Org ─────────────────────────────────────────────────────────────

export interface RegisterOrgPayload {
  orgName: string;
  orgEmail: string;
  password: string;
  adminUsername?: string;
}

export interface RegisterOrgResponse {
  success: boolean;
  message: string;
  token: string;
  id: string;
  email: string;
  username: string;
  orgId: string;
  orgName: string;
  slug: string;
  workspaceType: 'org';
  orgRole: 'admin';
  onboardingRequired: boolean;
}

export async function registerOrg(payload: RegisterOrgPayload): Promise<any> {
  try {
    return await postData('auth/register-org', payload);
  } catch (error: any) {
    return error;
  }
}

// ─── Workspace List ───────────────────────────────────────────────────────────

export interface WorkspaceEntry {
  type: 'personal' | 'org';
  id: string | null;
  label?: string;
  orgName?: string;
  slug?: string;
  url: string;
  role?: 'admin' | 'member';
}

export interface WorkspacesResponse {
  workspaces: WorkspaceEntry[];
  current: { type: string };
}

export async function getWorkspaces(): Promise<any> {
  try {
    return await getData('auth/workspaces');
  } catch (error: any) {
    return error;
  }
}

// ─── Switch Workspace ─────────────────────────────────────────────────────────

export interface SwitchWorkspaceResponse {
  success: boolean;
  token: string;
  workspaceType: 'personal' | 'org';
  orgId: string | null;
  orgRole: 'admin' | 'member' | null;
  orgName?: string | null;
  slug?: string | null;
}

export async function switchWorkspace(orgId: string | null): Promise<any> {
  try {
    return await postData('auth/switch-workspace', { orgId });
  } catch (error: any) {
    return error;
  }
}

// ─── Complete Onboarding (org-invited users) ──────────────────────────────────

export async function completeOnboarding(payload: RegisterPayload): Promise<any> {
  try {
    return await postData('auth/complete-onboarding', payload);
  } catch (error: any) {
    return error;
  }
}
