"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";

export type KhataActionResult = { error: string | null };

const schema = z.object({
  mauzaId: z.string().uuid(),
  khataNumber: z.string().trim().min(1).max(100),
  surveyType: z.string().trim().max(100).optional(),
  surveyYear: z.string().trim().max(20).optional(),
  sourceNotes: z.string().trim().max(2000).optional(),
});

export async function addKhataAction(_prev: KhataActionResult, formData: FormData): Promise<KhataActionResult> {
  const parsed = schema.safeParse({
    mauzaId: formData.get("mauzaId"),
    khataNumber: formData.get("khataNumber"),
    surveyType: formData.get("surveyType") || undefined,
    surveyYear: formData.get("surveyYear") || undefined,
    sourceNotes: formData.get("sourceNotes") || undefined,
  });
  if (!parsed.success) {
    return { error: "Choose a Mauza and enter the Khata number exactly as recorded." };
  }

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase.from("khatas").insert({
    family_id: current.familyId,
    mauza_id: parsed.data.mauzaId,
    khata_number: parsed.data.khataNumber,
    survey_type: parsed.data.surveyType ?? null,
    survey_year: parsed.data.surveyYear ?? null,
    source_notes: parsed.data.sourceNotes ?? null,
    created_by: user.id,
    updated_by: user.id,
  });
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/app/land/khatas");
  return { error: null };
}
