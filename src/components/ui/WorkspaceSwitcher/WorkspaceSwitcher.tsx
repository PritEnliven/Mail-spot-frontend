/**
 * WorkspaceSwitcher — renders a dropdown in the header listing all workspaces.
 * Only shown when the user belongs to more than one workspace.
 *
 * Local dev: switches by storing a new token + updating ms_org_slug, then reloads.
 * Production: navigates to workspace.url (optionally with a switch token).
 */
import { showError } from "@components/ui/toast/toastNotification";
import { useAuth } from "@context/AuthContext";
import { getWorkspaces, switchWorkspace, type WorkspaceEntry } from "@services/org/orgService";
import { getTenant } from "@utils/tenantUtil";
import { useCallback, useEffect, useRef, useState } from "react";
import { Dropdown } from "react-bootstrap";
import { userStorage } from '@utils/userStorage';

/**
 * True when NOT running on a real production subdomain.
 * Covers: localhost, *.localhost, LAN IPs (192.168.x.x, 10.x.x.x, 172.x.x.x),
 * and any custom dev host that is NOT a mailspot.ooo subdomain.
 * In these environments we reload the page instead of navigating to workspace.url.
 */
const tenantRoot = (import.meta.env.VITE_TENANT_ROOT_DOMAIN as string | undefined) ?? 'mailspot.ooo';
const IS_LOCAL_DEV =
  typeof window === "undefined"
    ? true
    : (() => {
        const h = window.location.hostname;
        if (h === "localhost" || h.endsWith(".localhost")) return true;
        // RFC-1918 private ranges
        if (/^192\.168\./.test(h) || /^10\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
        // Custom tenant root that isn't the real production domain
        if (tenantRoot !== "mailspot.ooo" && h.endsWith(`.${tenantRoot}`)) return true;
        // Bare host with VITE_FALLBACK_TENANT (IP / localhost) counts as local
        if (getTenant() && tenantRoot !== "mailspot.ooo") return true;
        return false;
      })();

interface WorkspaceSwitcherProps {
  onSwitch?: () => void;
}

const WorkspaceSwitcher = ({ onSwitch }: WorkspaceSwitcherProps) => {
  const { setAuth, workspaceType, orgName, currentOrgSlug } = useAuth();
  const [workspaces, setWorkspaces] = useState<WorkspaceEntry[]>([]);
  const [switching, setSwitching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const hasFetched = useRef(false);

  const fetchWorkspaces = useCallback(async () => {
    try {
      const res = await getWorkspaces();
      if (res?.workspaces) {
        setWorkspaces(res.workspaces);
      }
    } catch {
      // Silently fail — workspace switcher is optional UI
    }
  }, []);

  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true;
      fetchWorkspaces();
    }
  }, [fetchWorkspaces]);

  // Don't show switcher when only one workspace
  if (workspaces.length <= 1) return null;

  const currentLabel =
    workspaceType === "org" ? (orgName ?? currentOrgSlug ?? "Organization") : "Personal";

  const handleSwitch = async (ws: WorkspaceEntry) => {
    if (switching) return;
    setSwitching(true);
    setIsOpen(false);

    try {
      const res = await switchWorkspace(ws.id);
      if (!res?.token) {
        showError(res?.message || "Failed to switch workspace");
        return;
      }

      const newToken: string = res.token;
      const newSlug: string | null =
        ws.type === "org" ? (res.slug ?? ws.slug ?? getTenant() ?? null) : null;
      const newOrgName: string | null =
        ws.type === "org" ? (res.orgName ?? ws.orgName ?? null) : null;

      // Update legacy keys
      userStorage.setItem("token", newToken);

      setAuth({ token: newToken, orgSlug: newSlug, orgName: newOrgName });

      onSwitch?.();

      if (IS_LOCAL_DEV) {
        // Local dev: just reload — no subdomain navigation
        window.location.reload();
      } else {
        // Production: navigate to the workspace URL with the new token
        const url = new URL(ws.url);
        url.searchParams.set("wstoken", newToken);
        window.location.href = url.toString();
      }
    } catch (err: any) {
      showError(err?.message || "Failed to switch workspace");
    } finally {
      setSwitching(false);
    }
  };

  return (
    <Dropdown
      show={isOpen}
      onToggle={(next) => setIsOpen(next)}
      style={{ marginRight: 8 }}
    >
      <Dropdown.Toggle
        className="btn btn-secondary dropdown-toggle d-flex align-items-center"
        style={{
          fontSize: "0.8rem",
          padding: "4px 10px",
          borderRadius: 8,
          gap: 6,
          background: workspaceType === "org" ? "#dbeafe" : "#f3f4f6",
          color: workspaceType === "org" ? "#1d4ed8" : "#374151",
          border: `1px solid ${workspaceType === "org" ? "#bfdbfe" : "#e5e7eb"}`,
        }}
        disabled={switching}
      >
        {workspaceType === "org" ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="7" width="20" height="14" rx="2" />
            <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        )}
        {switching ? "Switching…" : currentLabel}
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </Dropdown.Toggle>

      <Dropdown.Menu
        className="dropdown-menu"
        style={{ minWidth: 220, padding: "6px 0", borderRadius: 10 }}
      >
        <div
          style={{
            padding: "6px 14px 4px",
            fontSize: "0.72rem",
            color: "#9ca3af",
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Switch Workspace
        </div>
        {workspaces.map((ws) => {
          const label =
            ws.type === "org" ? ws.orgName ?? ws.slug ?? "Org" : ws.label ?? "Personal";
          const isActive =
            ws.type === workspaceType &&
            (ws.type === "personal" || ws.slug === currentOrgSlug);
          return (
            <Dropdown.Item
              key={ws.type === "org" ? ws.id ?? ws.slug : "personal"}
              onClick={() => !isActive && handleSwitch(ws)}
              style={{
                padding: "9px 14px",
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: "0.84rem",
                color: isActive ? "#1d4ed8" : "#111827",
                background: isActive ? "#eff6ff" : "transparent",
                cursor: isActive ? "default" : "pointer",
              }}
            >
              {ws.type === "org" ? (
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    background: "#dbeafe",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    color: "#1d4ed8",
                  }}
                >
                  {(label[0] ?? "O").toUpperCase()}
                </span>
              ) : (
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    background: "#f3f4f6",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {label}
                </div>
                {ws.role && (
                  <div style={{ fontSize: "0.72rem", color: "#6b7280" }}>{ws.role}</div>
                )}
              </div>
              {isActive && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </Dropdown.Item>
          );
        })}
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default WorkspaceSwitcher;
