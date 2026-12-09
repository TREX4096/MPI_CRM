"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";

export type OwnershipActionResult = { error: string | null };

const schema = z.object({
  parcelId: z.string().uuid(),
  familyPersonId: z.string().uuid(),
  shareNumerator: z.coerce.number().positive().optional(),
  shareDenominator: z.coerce.number().positive().optional(),
  interestType: z.enum(["undivided_share", "demarcated_portion", "full", "unknown"]),
  acquisitionType: z.enum(["purchase", "inheritance", "gift", "partition", "exchange", "court_decree", "settlement", "other", "unknown"]),
  validFrom: z.string().trim().max(20).optional(),
  sourceDeedId: z.string().uuid().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function addOwnershipInterestAction(_prev: OwnershipActionResult, formData: FormData): Promise<OwnershipActionResult> {
  const parsed = schema.safeParse({
    parcelId: formData.get("parcelId"),
    familyPersonId: formData.get("familyPersonId"),
    shareNumerator: formData.get("shareNumerator") || undefined,
    shareDenominator: formData.get("shareDenominator") || undefined,
    interestType: formData.get("interestType"),
    acquisitionType: formData.get("acquisitionType"),
    validFrom: formData.get("validFrom") || undefined,
    sourceDeedId: formData.get("sourceDeedId") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { error: "Choose a plot, a person, an interest type and an acquisition type." };
  }

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase.from("ownership_interests").insert({
    family_id: current.familyId,
    parcel_id: parsed.data.parcelId,
    family_person_id: parsed.data.familyPersonId,
    share_numerator: parsed.data.shareNumerator ?? null,
    share_denominator: parsed.data.shareDenominator ?? null,
    interest_type: parsed.data.interestType,
    acquisition_type: parsed.data.acquisitionType,
    valid_from: parsed.data.validFrom ?? null,
    source_deed_id: parsed.data.sourceDeedId ?? null,
    notes: parsed.data.notes ?? null,
    created_by: user.id,
    updated_by: user.id,
  });
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/app/ownership");
  return { error: null };
}

export async function closeOwnershipInterestAction(formData: FormData) {
  const id = formData.get("id");
  const validUntil = formData.get("validUntil");
  if (typeof id !== "string" || typeof validUntil !== "string" || !validUntil) return;

  const { supabase, current } = await requireEditorContext();
  // Never deletes: closing an interest sets valid_until so history stays visible.
  await supabase.from("ownership_interests").update({ valid_until: validUntil }).eq("id", id).eq("family_id", current.familyId);

  revalidatePath("/app/ownership");
}
