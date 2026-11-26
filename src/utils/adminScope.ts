/**
 * Switches admin API calls between the platform admin (/admin)
 * and the workspace admin (/org/admin/panel). Set from AdminProvider
 * before any admin page fetches.
 */
type AdminApiMode = 'global' | 'org';

let mode: AdminApiMode = 'global';

export function setAdminApiMode(next: AdminApiMode) {
  mode = next;
}

export function isOrgAdminApiMode() {
  return mode === 'org';
}

/** Rewrite a platform admin path when the workspace panel is active. */
export function toOrgAdminApiUrl(url: string) {
  if (mode !== 'org') return url;
  const normalized = url.replace(/^\//, '');
  if (!/^admin\//.test(normalized) || normalized.startsWith('admin/login')) {
    return url;
  }
  const rewritten = normalized.replace(/^admin\//, 'org/admin/panel/');
  return url.startsWith('/') ? `/${rewritten}` : rewritten;
}
