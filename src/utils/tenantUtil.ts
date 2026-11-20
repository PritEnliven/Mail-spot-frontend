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
 *  3. Otherwise fall back to VITE_FALLBACK_TENANT (bare IP only).
 *
 * .env variables used:
 *   VITE_TENANT_ROOT_DOMAIN   e.g. "localhost"       (dev)
 *                              e.g. "mailspot.ooo"   (prod)
 *   VITE_FALLBACK_TENANT       e.g. "malabar"        (plain-IP org testing)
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

export const getTenant = (): string | null => {
  const rootDomain = (import.meta.env.VITE_TENANT_ROOT_DOMAIN as string | undefined)?.trim();
  const fallback = (import.meta.env.VITE_FALLBACK_TENANT as string | undefined)?.trim() || null;

  // window.location.hostname never includes the port
  const host = window.location.hostname.toLowerCase();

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

    // Bare apex: localhost or mailspot.ooo → personal
    if (host === rootDomain.toLowerCase() || host === 'localhost') {
      return null;
    }
  } else if (host === 'localhost') {
    return null;
  }

  // Bare IP / unknown host → optional org fallback for LAN testing
  if (fallback && isReservedTenantSlug(fallback)) return null;
  return fallback;
};
