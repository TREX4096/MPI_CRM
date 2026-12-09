import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FamilyRole, MembershipStatus } from "@/lib/supabase/database.types";

export const CURRENT_FAMILY_COOKIE = "current_family_id";

export interface MembershipSummary {
  familyId: string;
  familyName: string;
  role: FamilyRole;
  status: MembershipStatus;
}

/**
 * Loads the signed-in user and their family memberships. This never trusts
 * a client-supplied family id or role: the active membership list always
 * comes from a server-side, RLS-scoped query keyed off auth.uid(), and the
 * "current" family is only ever one the user is confirmed to belong to.
 */
export async function getFamilyContext() {
  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login");
  }
  const user = userData.user;

  const { data: rows } = await supabase
    .from("family_memberships")
    .select("family_id, role, status, families(name)")
    .eq("user_id", user.id);

  const memberships: MembershipSummary[] = (rows ?? []).map((row) => ({
    familyId: row.family_id,
    familyName: (row.families as { name: string } | null)?.name ?? "Unknown family",
    role: row.role,
    status: row.status,
  }));

  const activeMemberships = memberships.filter((m) => m.status === "active");

  const cookieStore = await cookies();
  const requestedFamilyId = cookieStore.get(CURRENT_FAMILY_COOKIE)?.value;
  const current =
    activeMemberships.find((m) => m.familyId === requestedFamilyId) ?? activeMemberships[0] ?? null;

  return {
    supabase,
    user,
    memberships,
    activeMemberships,
    current,
  };
}

export async function requireFamilyContext() {
  const ctx = await getFamilyContext();
  if (!ctx.current) {
    redirect("/onboarding");
  }
  return { ...ctx, current: ctx.current };
}
