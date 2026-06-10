import { SUPERADMIN_ROLE_SLUG } from "@/lib/constants";

export type SessionRole = {
  id: string;
  name: string;
  slug: string;
  scopes: string[];
};

export function isSuperAdmin(role?: SessionRole | null): boolean {
  return role?.slug === SUPERADMIN_ROLE_SLUG;
}

export function hasScope(
  role: SessionRole | null | undefined,
  scopeSlug: string
): boolean {
  if (!role) return false;
  if (isSuperAdmin(role)) return true;
  return role.scopes.includes(scopeSlug);
}

export function canAccessAdmin(role?: SessionRole | null): boolean {
  return isSuperAdmin(role);
}
