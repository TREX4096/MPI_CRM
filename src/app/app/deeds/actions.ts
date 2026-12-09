"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";

export type DeedActionResult = { error: string | null };

const deedSchema = z.object({
  deedNumber: z.string().trim().max(100).optional(),
  deedType: z.enum(["sale", "gift", "partition", "exchange", "settlement", "will", "court_decree", "other", "unknown"]),
  registrationDate: z.string().trim().max(20).optional(),
  registrationOffice: z.string().trim().max(300).optional(),
  considerationAmount: z.coerce.number().nonnegative().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function addDeedAction(_prev: DeedActionResult, formData: FormData): Promise<DeedActionResult> {
  const parsed = deedSchema.safeParse({
    deedNumber: formData.get("deedNumber") || undefined,
    deedType: formData.get("deedType"),
    registrationDate: formData.get("registrationDate") || undefined,
    registrationOffice: formData.get("registrationOffice") || undefined,
    considerationAmount: formData.get("considerationAmount") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { error: "Choose a deed type." };
  }

  const { supabase, current, user } = await requireEditorContext();
  const { data, error } = await supabase
    .from("deeds")
    .insert({
      family_id: current.familyId,
      deed_number: parsed.data.deedNumber ?? null,
      deed_type: parsed.data.deedType,
      registration_date: parsed.data.registrationDate ?? null,
      registration_office: parsed.data.registrationOffice ?? null,
      consideration_amount: parsed.data.considerationAmount ?? null,
      notes: parsed.data.notes ?? null,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id")
    .single();
  if (error || !data) {
    return { error: error?.message ?? "Could not create deed." };
  }

  revalidatePath("/app/deeds");
  return { error: null };
}

const partySchema = z.object({
  deedId: z.string().uuid(),
  partyRole: z.enum(["seller", "purchaser", "donor", "donee", "testator", "beneficiary", "witness", "other"]),
  personNameAsRecorded: z.string().trim().min(1).max(300),
  familyPersonId: z.string().uuid().optional(),
  addressAsRecorded: z.string().trim().max(500).optional(),
});

export async function addDeedPartyAction(_prev: DeedActionResult, formData: FormData): Promise<DeedActionResult> {
  const parsed = partySchema.safeParse({
    deedId: formData.get("deedId"),
    partyRole: formData.get("partyRole"),
    personNameAsRecorded: formData.get("personNameAsRecorded"),
    familyPersonId: formData.get("familyPersonId") || undefined,
    addressAsRecorded: formData.get("addressAsRecorded") || undefined,
  });
  if (!parsed.success) {
    return { error: "Enter the party's role and name as recorded." };
  }

  const { supabase, current } = await requireEditorContext();
  const { error } = await supabase.from("deed_parties").insert({
    family_id: current.familyId,
    deed_id: parsed.data.deedId,
    party_role: parsed.data.partyRole,
    person_name_as_recorded: parsed.data.personNameAsRecorded,
    family_person_id: parsed.data.familyPersonId ?? null,
    address_as_recorded: parsed.data.addressAsRecorded ?? null,
  });
  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/app/deeds/${parsed.data.deedId}`);
  return { error: null };
}

const linkParcelSchema = z.object({
  deedId: z.string().uuid(),
  parcelId: z.string().uuid(),
  shareNumerator: z.coerce.number().positive().optional(),
  shareDenominator: z.coerce.number().positive().optional(),
});

export async function linkDeedParcelAction(_prev: DeedActionResult, formData: FormData): Promise<DeedActionResult> {
  const parsed = linkParcelSchema.safeParse({
    deedId: formData.get("deedId"),
    parcelId: formData.get("parcelId"),
    shareNumerator: formData.get("shareNumerator") || undefined,
    shareDenominator: formData.get("shareDenominator") || undefined,
  });
  if (!parsed.success) {
    return { error: "Choose a plot to link." };
  }

  const { supabase, current } = await requireEditorContext();
  const { error } = await supabase.from("deed_parcels").insert({
    family_id: current.familyId,
    deed_id: parsed.data.deedId,
    parcel_id: parsed.data.parcelId,
    share_numerator: parsed.data.shareNumerator ?? null,
    share_denominator: parsed.data.shareDenominator ?? null,
  });
  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/app/deeds/${parsed.data.deedId}`);
  return { error: null };
}
