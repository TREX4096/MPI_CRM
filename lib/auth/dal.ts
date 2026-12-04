import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import type { PermissionCode } from "@/lib/permissions/constants";

/**
 * Data Access Layer: the one place that reads the session and resolves it
 * to an authorized application user. Server Components, Server Actions and
 * Route Handlers must go through this rather than trusting client state —
 * see PLAN.md section 26.1 and the Next.js authentication guide's DAL
 * pattern. `cache()` de-dupes repeated calls within one render pass only;
 * each Server Action / Route Handler invocation still re-verifies.
 */

const profileWithAccess = {
  roleAssignments: {
    include: {
      role: {
        include: {
          permissions: { include: { permission: true } },
        },
      },
      department: true,
    },
  },
  // Cheap existence checks for the Teacher/Student portal nav items --
  // whether this account is *linked* to an academic record, independent
  // of the PERMISSIONS-code system (a Student holds no permission codes
  // at all; see lib/permissions/constants.ts).
  facultyProfile: { select: { id: true } },
  studentProfile: { select: { id: true } },
} as const;

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export const getSupabaseUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export const getCurrentUser = cache(async () => {
  const supabaseUser = await getSupabaseUser();
  if (!supabaseUser) return null;

  const profile = await prisma.userProfile.findUnique({
    where: { supabaseUserId: supabaseUser.id },
    include: profileWithAccess,
  });

  if (!profile || profile.status !== "ACTIVE") return null;

  return profile;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export function getPermissionCodes(user: CurrentUser): Set<string> {
  const codes = new Set<string>();
  for (const assignment of user.roleAssignments) {
    for (const rolePermission of assignment.role.permissions) {
      codes.add(rolePermission.permission.code);
    }
  }
  return codes;
}

export function hasPermission(user: CurrentUser, code: PermissionCode): boolean {
  return getPermissionCodes(user).has(code);
}

export function getRoleCodes(user: CurrentUser): Set<string> {
  return new Set(user.roleAssignments.map((a) => a.role.code));
}

/** Redirects to /login (no session) or /dashboard (authenticated but lacking the permission). */
export async function requirePermission(code: PermissionCode) {
  const user = await requireUser();
  if (!hasPermission(user, code)) {
    redirect("/dashboard?error=forbidden");
  }
  return user;
}

/**
 * For pages shared by two otherwise-unrelated permission holders (e.g. a
 * Programme detail page that both Academic Admin and OBE Admin need to
 * reach, for different sections of the same page). Individual sections
 * still gate their own controls with hasPermission for the specific code
 * they need -- this only gets the viewer past the page-level door.
 */
export async function requireAnyPermission(codes: PermissionCode[]) {
  const user = await requireUser();
  const codesHeld = getPermissionCodes(user);
  if (!codes.some((code) => codesHeld.has(code))) {
    redirect("/dashboard?error=forbidden");
  }
  return user;
}
