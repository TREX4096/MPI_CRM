"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";

export type ActionResult = { error: string | null };

const schema = z.object({
  applicationNumber: z.string().trim().max(100).optional(),
  mutationType: z.string().trim().max(200).optional(),
  applicationDate: z.string().trim().max(20).optional(),
  authority: z.string().trim().max(300).optional(),
});

export async function addMutationAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse({
    applicationNumber: formData.get("applicationNumber") || undefined,
    mutationType: formData.get("mutationType") || undefined,
    applicationDate: formData.get("applicationDate") || undefined,
    authority: formData.get("authority") || undefined,
  });
  if (!parsed.success) return { error: "Check the mutation details." };

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase.from("mutations").insert({
    family_id: current.familyId,
    application_number: parsed.data.applicationNumber ?? null,
    mutation_type: parsed.data.mutationType ?? null,
    application_date: parsed.data.applicationDate ?? null,
    authority: parsed.data.authority ?? null,
    created_by: user.id,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/revenue/mutations");
  return { error: null };
}

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["submitted", "under_process", "query_raised", "approved", "rejected", "appealed", "withdrawn", "unknown"]),
});

export async function updateMutationStatusAction(formData: FormData) {
  const parsed = statusSchema.safeParse({ id: formData.get("id"), status: formData.get("status") });
  if (!parsed.success) return;

  const { supabase, current } = await requireEditorContext();
  await supabase.from("mutations").update({ status: parsed.data.status }).eq("id", parsed.data.id).eq("family_id", current.familyId);

  revalidatePath("/app/revenue/mutations");
}
