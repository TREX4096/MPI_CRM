import { requireFamilyContext } from "./context";
import type { FamilyRole } from "@/lib/supabase/database.types";

const EDITOR_ROLES: FamilyRole[] = ["super_admin", "family_admin", "family_editor"];
const ADMIN_ROLES: FamilyRole[] = ["super_admin", "family_admin"];

/**
 * Server-side authorization for mutating server actions. This is
 * defense-in-depth, not the source of truth: RLS on the database is what
 * actually blocks an unauthorized write (see plan.md section 5 rule 2).
 * This guard exists so a disallowed action fails fast with a clear reason
 * instead of surfacing a raw Postgres RLS error to the UI.
 */
export async function requireEditorContext() {
  const ctx = await requireFamilyContext();
  if (!EDITOR_ROLES.includes(ctx.current.role)) {
    throw new Error("Viewers cannot create or edit records.");
  }
  return ctx;
}

export async function requireAdminContext() {
  const ctx = await requireFamilyContext();
  if (!ADMIN_ROLES.includes(ctx.current.role)) {
    throw new Error("Only family admins can perform this action.");
  }
  return ctx;
}
