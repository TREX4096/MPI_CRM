"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";

export type ActionResult = { error: string | null };

const schema = z.object({
  mauzaId: z.string().uuid(),
  jamabandiNumber: z.string().trim().max(100).optional(),
  raiyatNameAsRecorded: z.string().trim().min(1).max(300),
  khataNumberAsRecorded: z.string().trim().max(100).optional(),
  sourceDate: z.string().trim().max(20).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function addJamabandiAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse({
    mauzaId: formData.get("mauzaId"),
    jamabandiNumber: formData.get("jamabandiNumber") || undefined,
    raiyatNameAsRecorded: formData.get("raiyatNameAsRecorded"),
    khataNumberAsRecorded: formData.get("khataNumberAsRecorded") || undefined,
    sourceDate: formData.get("sourceDate") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { error: "Choose a Mauza and enter the raiyat name as recorded." };
  }

  const { supabase, current, user } = await requireEditorContext();
  const { data, error } = await supabase
    .from("jamabandi_records")
    .insert({
      family_id: current.familyId,
      mauza_id: parsed.data.mauzaId,
      jamabandi_number: parsed.data.jamabandiNumber ?? null,
      raiyat_name_as_recorded: parsed.data.raiyatNameAsRecorded,
      khata_number_as_recorded: parsed.data.khataNumberAsRecorded ?? null,
      source_date: parsed.data.sourceDate ?? null,
      notes: parsed.data.notes ?? null,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id")
    .single();
  if (error || !data) {
    return { error: error?.message ?? "Could not add Jamabandi record." };
  }

  revalidatePath("/app/revenue/jamabandi");
  return { error: null };
}

const linkParcelSchema = z.object({
  jamabandiRecordId: z.string().uuid(),
  parcelId: z.string().uuid(),
  areaAsRecorded: z.string().trim().max(100).optional(),
  rentAsRecorded: z.string().trim().max(100).optional(),
});

export async function linkJamabandiParcelAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = linkParcelSchema.safeParse({
    jamabandiRecordId: formData.get("jamabandiRecordId"),
    parcelId: formData.get("parcelId"),
    areaAsRecorded: formData.get("areaAsRecorded") || undefined,
    rentAsRecorded: formData.get("rentAsRecorded") || undefined,
  });
  if (!parsed.success) return { error: "Choose a plot to link." };

  const { supabase, current } = await requireEditorContext();
  const { error } = await supabase.from("jamabandi_parcels").insert({
    family_id: current.familyId,
    jamabandi_record_id: parsed.data.jamabandiRecordId,
    parcel_id: parsed.data.parcelId,
    area_as_recorded: parsed.data.areaAsRecorded ?? null,
    rent_as_recorded: parsed.data.rentAsRecorded ?? null,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/revenue/jamabandi");
  return { error: null };
}
