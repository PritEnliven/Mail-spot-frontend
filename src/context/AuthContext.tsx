/**
 * AuthContext — multi-tenant org workspace state
 *
 * Decodes the JWT stored in localStorage and exposes:
 *   workspaceType, orgId, orgRole, currentOrgSlug, onboardingRequired
 *
 * Also provides helpers to update auth state after login / workspace switch.
 */

import { getTenant } from '@utils/tenantUtil';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type WorkspaceType = 'personal' | 'org';
export type OrgRole = 'admin' | 'member' | null;

export interface JwtPayload {
  id: string;
  email: string;
  role: 'user' | 'admin';
  workspaceType: WorkspaceType;
  orgId: string | null;
  orgRole: OrgRole;
  iat: number;
  exp: number;
}

export interface AuthState {
  token: string | null;
  workspaceType: WorkspaceType;
  orgId: string | null;
  orgRole: OrgRole;
  currentOrgSlug: string | null;
  onboardingRequired: boolean;
  /** Org name stored after register-org / login response */
  orgName: string | null;
}

interface AuthContextType extends AuthState {
  /** Call after a successful login / register-org / switch-workspace */
  setAuth: (params: {
    token: string;
    orgSlug?: string | null;
    onboardingRequired?: boolean;
    orgName?: string | null;
  }) => void;
  /** Fully clears auth (logout) */
  clearAuth: () => void;
  /** Re-read from localStorage (e.g. after page reload) */
  refreshAuth: () => void;
  isOrgAdmin: boolean;
  isOrgWorkspace: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const base64 = token.split('.')[1];
    if (!base64) return null;
    const json = atob(base64.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

const DEFAULT_STATE: AuthState = {
  token: null,
  workspaceType: 'personal',
  orgId: null,
  orgRole: null,
  currentOrgSlug: null,
  onboardingRequired: false,
  orgName: null,
};

function readAuthFromStorage(): AuthState {
  const token = localStorage.getItem('token');
  if (!token) return DEFAULT_STATE;

  const payload = decodeJwt(token);
  // Hostname / env fallback wins over a stale localStorage slug
  const orgSlug = getTenant() || localStorage.getItem('ms_org_slug');
  const onboardingRequired = localStorage.getItem('ms_onboarding_required') === 'true';
  const orgName = localStorage.getItem('ms_org_name');

  return {
    token,
    workspaceType: payload?.workspaceType ?? 'personal',
    orgId: payload?.orgId ?? null,
    orgRole: payload?.orgRole ?? null,
    currentOrgSlug: orgSlug || null,
    onboardingRequired,
    orgName: orgName || null,
  };
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<AuthState>(readAuthFromStorage);

  // Personal hosts (enliven.localhost / localhost) must not keep a stale org slug
  useEffect(() => {
    if (!getTenant() && localStorage.getItem('ms_org_slug')) {
      const host = window.location.hostname.toLowerCase();
      const root = ((import.meta.env.VITE_TENANT_ROOT_DOMAIN as string | undefined) || '').trim().toLowerCase();
      const isPersonal =
        host === 'localhost' ||
        host === root ||
        host === 'enliven.localhost' ||
        (root && host === `enliven.${root}`);
      if (isPersonal) {
        localStorage.removeItem('ms_org_slug');
        setState(readAuthFromStorage());
      }
    }
  }, []);

  const refreshAuth = useCallback(() => {
    setState(readAuthFromStorage());
  }, []);

  // Keep in sync if another tab writes to localStorage
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === 'token' || e.key === 'ms_org_slug' || e.key === 'ms_onboarding_required') {
        refreshAuth();
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, [refreshAuth]);

  const setAuth = useCallback(
    ({
      token,
      orgSlug = null,
      onboardingRequired = false,
      orgName = null,
    }: {
      token: string;
      orgSlug?: string | null;
      onboardingRequired?: boolean;
      orgName?: string | null;
    }) => {
      // Persist to localStorage
      localStorage.setItem('token', token);

      // Persist explicit slug; if omitted, keep whatever getTenant() resolves
      const resolvedSlug = orgSlug || getTenant();
      if (resolvedSlug) {
        localStorage.setItem('ms_org_slug', resolvedSlug);
      } else {
        localStorage.removeItem('ms_org_slug');
      }

      if (onboardingRequired) {
        localStorage.setItem('ms_onboarding_required', 'true');
      } else {
        localStorage.removeItem('ms_onboarding_required');
      }

      if (orgName) {
        localStorage.setItem('ms_org_name', orgName);
      } else {
        localStorage.removeItem('ms_org_name');
      }

      const payload = decodeJwt(token);
      setState({
        token,
        workspaceType: payload?.workspaceType ?? 'personal',
        orgId: payload?.orgId ?? null,
        orgRole: payload?.orgRole ?? null,
        currentOrgSlug: resolvedSlug || null,
        onboardingRequired,
        orgName: orgName || null,
      });
    },
    []
  );

  const clearAuth = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('ms_org_slug');
    localStorage.removeItem('ms_onboarding_required');
    localStorage.removeItem('ms_org_name');
    setState(DEFAULT_STATE);
  }, []);

  const isOrgWorkspace = state.workspaceType === 'org';
  const isOrgAdmin = isOrgWorkspace && state.orgRole === 'admin';

  return (
    <AuthContext.Provider
      value={{ ...state, setAuth, clearAuth, refreshAuth, isOrgAdmin, isOrgWorkspace }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
};
