import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Building2, Users, ScrollText } from "lucide-react";
import { PERMISSIONS, type PermissionCode } from "@/lib/permissions/constants";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Omit to show to every signed-in user. */
  permission?: PermissionCode;
};

/**
 * Phase 1 navigation. Every entry here links to a page that is actually
 * built and database-connected — per PLAN.md's "do not build disconnected
 * placeholder pages." Later phases add groups (Academic Management,
 * Inventory, Evaluation, PO-CO Attainment, ...) per PLAN.md section 6.
 */
export const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  {
    title: "Institution Profile",
    href: "/settings/institution",
    icon: Building2,
    permission: PERMISSIONS.INSTITUTION_MANAGE,
  },
  {
    title: "Administrators",
    href: "/users",
    icon: Users,
    permission: PERMISSIONS.USERS_READ,
  },
  {
    title: "Audit Log",
    href: "/audit-logs",
    icon: ScrollText,
    permission: PERMISSIONS.AUDIT_READ,
  },
];

export function filterNavItems(items: NavItem[], permissionCodes: Set<string>): NavItem[] {
  return items.filter((item) => !item.permission || permissionCodes.has(item.permission));
}
