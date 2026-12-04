import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Building2,
  Users,
  ScrollText,
  Landmark,
  CalendarRange,
  GraduationCap,
  Layers,
  BookOpen,
  UserCog,
  UsersRound,
} from "lucide-react";
import { PERMISSIONS, type PermissionCode } from "@/lib/permissions/constants";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Omit to show to every signed-in user. An array means "any of these". */
  permission?: PermissionCode | PermissionCode[];
};

export type NavGroup = {
  /** Omit for an ungrouped top-level section (no SidebarGroupLabel). */
  title?: string;
  items: NavItem[];
};

/**
 * Navigation, grouped per PLAN.md section 6. Every entry links to a page
 * that is actually built and database-connected — per PLAN.md's "do not
 * build disconnected placeholder pages." Later phases add Inventory,
 * Evaluation, PO-CO Attainment, Reports, etc.
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ title: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Academic Management",
    items: [
      {
        title: "Departments",
        href: "/academic/departments",
        icon: Landmark,
        permission: PERMISSIONS.DEPARTMENTS_MANAGE,
      },
      {
        title: "Academic Years",
        href: "/academic/academic-years",
        icon: CalendarRange,
        permission: PERMISSIONS.ACADEMIC_SESSIONS_MANAGE,
      },
      {
        title: "Programmes",
        href: "/academic/programmes",
        icon: GraduationCap,
        // OBE Admin also needs this page open, for its Outcome Framework tab.
        permission: [PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE, PERMISSIONS.OBE_PO_MANAGE],
      },
      {
        title: "Semesters",
        href: "/academic/semesters",
        icon: Layers,
        permission: PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
      },
      {
        title: "Subjects",
        href: "/academic/subjects",
        icon: BookOpen,
        // OBE Admin/Faculty also need this page open, for Course Outcomes/mapping.
        permission: [PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE, PERMISSIONS.OBE_CO_MANAGE],
      },
      {
        title: "Faculty",
        href: "/academic/faculty",
        icon: UserCog,
        permission: PERMISSIONS.FACULTY_MANAGE,
      },
      {
        title: "Students",
        href: "/academic/students",
        icon: UsersRound,
        permission: PERMISSIONS.STUDENTS_MANAGE,
      },
    ],
  },
  {
    title: "Platform",
    items: [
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
    ],
  },
];

export function filterNavItems(items: NavItem[], permissionCodes: Set<string>): NavItem[] {
  return items.filter((item) => {
    if (!item.permission) return true;
    const required = Array.isArray(item.permission) ? item.permission : [item.permission];
    return required.some((code) => permissionCodes.has(code));
  });
}

export function filterNavGroups(groups: NavGroup[], permissionCodes: Set<string>): NavGroup[] {
  return groups
    .map((group) => ({ ...group, items: filterNavItems(group.items, permissionCodes) }))
    .filter((group) => group.items.length > 0);
}

/** Flat list, e.g. for the topbar breadcrumb lookup. */
export function flattenNavGroups(groups: NavGroup[]): NavItem[] {
  return groups.flatMap((g) => g.items);
}
