/**
 * getTenant — resolves the current tenant slug from the hostname.
 *
 * Strategy (in order):
 *  1. If the hostname ends with ".<VITE_TENANT_ROOT_DOMAIN>", the leading
 *     segment is the tenant slug — unless it is a reserved personal host
 *     (e.g. enliven.localhost → individual login, not an org).
 *       Org        : malabar.localhost:5173  → "malabar"
 *       Personal   : enliven.localhost:5173  → null
 *       Production : malabar.mailspot.ooo    → "malabar"
 *  2. Apex hosts (localhost / root domain) → null (personal).
 *  3. Bare LAN IP (192.168.x.x, etc.) → null (personal — same as global URL).
 *     Org users must use {slug}.localhost, not the IP.
 *
 * .env variables used:
 *   VITE_TENANT_ROOT_DOMAIN   e.g. "localhost"       (dev)
 *                              e.g. "mailspot.ooo"   (prod)
 */

/** Subdomains that mean the main personal app — never treated as an org slug. */
export const RESERVED_TENANT_SLUGS = new Set([
  'www',
  'api',
  'mail',
  'app',
  'admin',
  'static',
  'cdn',
  'dev',
  'staging',
  'enliven', // main individual login/register host (enliven.localhost / enliven.mailspot.ooo)
]);

export const isReservedTenantSlug = (slug: string | null | undefined): boolean => {
  if (!slug) return false;
  return RESERVED_TENANT_SLUGS.has(String(slug).toLowerCase().trim());
};

/** RFC-1918 / loopback — treated as the global personal app, never an org host. */
export const isPrivateOrLoopbackHost = (hostname: string): boolean => {
  const h = String(hostname || '').toLowerCase();
  if (h === 'localhost' || h === '127.0.0.1' || h === '::1') return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  return false;
};

const getDevOrgSlug = (): string | null => {
  const slug = (import.meta.env.VITE_DEV_ORG_SLUG as string | undefined)?.trim().toLowerCase() || null;
  if (!slug || isReservedTenantSlug(slug)) return null;
  return slug;
};

/**
 * True when the current browser host is the personal/global app
 * (enliven.*, localhost, apex, or bare LAN IP without VITE_DEV_ORG_SLUG) — not an org subdomain.
 */
export const isPersonalHost = (): boolean => {
  if (typeof window === 'undefined') return true;

  const host = window.location.hostname.toLowerCase();
  const rootDomain = (
    (import.meta.env.VITE_TENANT_ROOT_DOMAIN as string | undefined) || ''
  )
  .trim()
  .toLowerCase();

  if (isPrivateOrLoopbackHost(host)) {
    return !getDevOrgSlug();
  }
  
  if (rootDomain && host === rootDomain) return true;                       

  if (host === 'enliven.localhost') return true;

  if (rootDomain && host === `enliven.${rootDomain}`) return true;                
  
  // Reserved subdomain on the tenant root → personal
  if (rootDomain && host.endsWith(`.${rootDomain}`)) {
    const slug = host.slice(0, host.length - rootDomain.length - 1);
    if (slug && !slug.includes('.') && isReservedTenantSlug(slug)) return true;   
  }

  return false;
};

export const getTenant = (): string | null => {
  const rootDomain = (import.meta.env.VITE_TENANT_ROOT_DOMAIN as string | undefined)?.trim();

  // window.location.hostname never includes the port
  const host = window.location.hostname.toLowerCase();

  // Bare IP / localhost → use VITE_DEV_ORG_SLUG when set, otherwise personal (null)
  if (isPrivateOrLoopbackHost(host)) {
    return getDevOrgSlug();                      
  }                                                            

  if (rootDomain) {
    const suffix = `.${rootDomain.toLowerCase()}`;

    if (host.endsWith(suffix)) {
      // e.g. "malabar.localhost" → "malabar" | "enliven.localhost" → reserved
      const slug = host.slice(0, host.length - suffix.length);

      if (slug && !slug.includes('.')) {
        // Reserved = personal app (individual login/register)
        if (isReservedTenantSlug(slug)) return null;
        return slug;
      }
    }

    // Bare apex: mailspot.ooo → personal
    if (host === rootDomain.toLowerCase()) {
      return null;
    }
  }

  return null;
};
