"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";
import { convertAreaToSqm } from "@/lib/land/area";

export type ParcelActionResult = { error: string | null };

const schema = z.object({
  mauzaId: z.string().uuid(),
  khataId: z.string().uuid().optional(),
  khesraNumber: z.string().trim().min(1).max(100),
  subPlotNumber: z.string().trim().max(100).optional(),
  surveyType: z.string().trim().max(100).optional(),
  surveyYear: z.string().trim().max(20).optional(),
  originalAreaValue: z.coerce.number().positive().optional(),
  originalAreaUnit: z.string().trim().max(50).optional(),
  originalAreaText: z.string().trim().max(200).optional(),
  landClassificationAsRecorded: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function addParcelAction(_prev: ParcelActionResult, formData: FormData): Promise<ParcelActionResult> {
  const parsed = schema.safeParse({
    mauzaId: formData.get("mauzaId"),
    khataId: formData.get("khataId") || undefined,
    khesraNumber: formData.get("khesraNumber"),
    subPlotNumber: formData.get("subPlotNumber") || undefined,
    surveyType: formData.get("surveyType") || undefined,
    surveyYear: formData.get("surveyYear") || undefined,
    originalAreaValue: formData.get("originalAreaValue") || undefined,
    originalAreaUnit: formData.get("originalAreaUnit") || undefined,
    originalAreaText: formData.get("originalAreaText") || undefined,
    landClassificationAsRecorded: formData.get("landClassificationAsRecorded") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { error: "Choose a Mauza and enter the Khesra number exactly as recorded." };
  }

  const { areaSqm, convertible } = convertAreaToSqm(parsed.data.originalAreaValue ?? null, parsed.data.originalAreaUnit ?? null);

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase.from("land_parcels").insert({
    family_id: current.familyId,
    mauza_id: parsed.data.mauzaId,
    khata_id: parsed.data.khataId ?? null,
    khesra_number: parsed.data.khesraNumber,
    sub_plot_number: parsed.data.subPlotNumber ?? null,
    survey_type: parsed.data.surveyType ?? null,
    survey_year: parsed.data.surveyYear ?? null,
    original_area_value: parsed.data.originalAreaValue ?? null,
    original_area_unit: parsed.data.originalAreaUnit ?? null,
    original_area_text: parsed.data.originalAreaText ?? (parsed.data.originalAreaValue && parsed.data.originalAreaUnit ? `${parsed.data.originalAreaValue} ${parsed.data.originalAreaUnit}` : null),
    area_sqm: convertible ? areaSqm : null,
    land_classification_as_recorded: parsed.data.landClassificationAsRecorded ?? null,
    notes: parsed.data.notes ?? null,
    created_by: user.id,
    updated_by: user.id,
  });
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/app/land/parcels");
  return { error: null };
}
