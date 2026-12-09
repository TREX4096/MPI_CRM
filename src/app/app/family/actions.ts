"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminContext, requireEditorContext } from "@/lib/family/guard";
import { getFamilyContext } from "@/lib/family/context";

export type FamilyActionResult = { error: string | null };

const inviteSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(["family_admin", "family_editor", "family_viewer"]),
});

export async function inviteMemberAction(_prev: FamilyActionResult, formData: FormData): Promise<FamilyActionResult> {
  const parsed = inviteSchema.safeParse({ email: formData.get("email"), role: formData.get("role") });
  if (!parsed.success) {
    return { error: "Enter a valid email and choose a role." };
  }

  const { supabase, current } = await requireAdminContext();
  const { error } = await supabase.rpc("invite_family_member", {
    p_family_id: current.familyId,
    p_email: parsed.data.email,
    p_role: parsed.data.role,
  });
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/app/family");
  return { error: null };
}

const roleSchema = z.enum(["super_admin", "family_admin", "family_editor", "family_viewer"]);

export async function changeRoleAction(formData: FormData) {
  const membershipId = formData.get("membershipId");
  const parsedRole = roleSchema.safeParse(formData.get("role"));
  if (typeof membershipId !== "string" || !parsedRole.success) return;

  const { supabase, current } = await requireAdminContext();
  await supabase
    .from("family_memberships")
    .update({ role: parsedRole.data })
    .eq("id", membershipId)
    .eq("family_id", current.familyId);

  revalidatePath("/app/family");
}

export async function revokeMemberAction(formData: FormData) {
  const membershipId = formData.get("membershipId");
  if (typeof membershipId !== "string") return;

  const { supabase, current } = await requireAdminContext();
  await supabase
    .from("family_memberships")
    .update({ status: "revoked" })
    .eq("id", membershipId)
    .eq("family_id", current.familyId);

  revalidatePath("/app/family");
}

export async function reactivateMemberAction(formData: FormData) {
  const membershipId = formData.get("membershipId");
  if (typeof membershipId !== "string") return;

  const { supabase, current } = await requireAdminContext();
  await supabase
    .from("family_memberships")
    .update({ status: "active", joined_at: new Date().toISOString() })
    .eq("id", membershipId)
    .eq("family_id", current.familyId);

  revalidatePath("/app/family");
}

export async function acceptInviteAction(formData: FormData) {
  const membershipId = formData.get("membershipId");
  if (typeof membershipId !== "string") return;

  const { supabase, user } = await getFamilyContext();
  await supabase
    .from("family_memberships")
    .update({ status: "active", joined_at: new Date().toISOString() })
    .eq("id", membershipId)
    .eq("user_id", user.id)
    .eq("status", "invited");

  revalidatePath("/app/family");
  revalidatePath("/onboarding");
}

const familyPersonSchema = z.object({
  fullName: z.string().trim().min(1).max(300),
  nameHi: z.string().trim().max(300).optional(),
  relationshipLabel: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function addFamilyPersonAction(_prev: FamilyActionResult, formData: FormData): Promise<FamilyActionResult> {
  const parsed = familyPersonSchema.safeParse({
    fullName: formData.get("fullName"),
    nameHi: formData.get("nameHi") || undefined,
    relationshipLabel: formData.get("relationshipLabel") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { error: "Enter the person's name." };
  }

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase.from("family_people").insert({
    family_id: current.familyId,
    full_name: parsed.data.fullName,
    name_hi: parsed.data.nameHi ?? null,
    relationship_label: parsed.data.relationshipLabel ?? null,
    notes: parsed.data.notes ?? null,
    created_by: user.id,
    updated_by: user.id,
  });
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/app/family");
  return { error: null };
}
