"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";

export type ActionResult = { error: string | null };

const schema = z.object({
  applicationNumber: z.string().trim().max(100).optional(),
  correctionType: z.string().trim().max(200).optional(),
  applicationDate: z.string().trim().max(20).optional(),
  authority: z.string().trim().max(300).optional(),
});

export async function addCorrectionAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse({
    applicationNumber: formData.get("applicationNumber") || undefined,
    correctionType: formData.get("correctionType") || undefined,
    applicationDate: formData.get("applicationDate") || undefined,
    authority: formData.get("authority") || undefined,
  });
  if (!parsed.success) return { error: "Check the correction application details." };

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase.from("correction_applications").insert({
    family_id: current.familyId,
    application_number: parsed.data.applicationNumber ?? null,
    correction_type: parsed.data.correctionType ?? null,
    application_date: parsed.data.applicationDate ?? null,
    authority: parsed.data.authority ?? null,
    created_by: user.id,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/revenue/corrections");
  return { error: null };
}
