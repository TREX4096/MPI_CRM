"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";

export type ActionResult = { error: string | null };

const schema = z.object({
  mauzaId: z.string().uuid(),
  applicationNumber: z.string().trim().max(100).optional(),
  applicantNameAsRecorded: z.string().trim().max(300).optional(),
  applicationDate: z.string().trim().max(20).optional(),
  issuingAuthority: z.string().trim().max(300).optional(),
  followUpDate: z.string().trim().max(20).optional(),
});

export async function addLpcApplicationAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse({
    mauzaId: formData.get("mauzaId"),
    applicationNumber: formData.get("applicationNumber") || undefined,
    applicantNameAsRecorded: formData.get("applicantNameAsRecorded") || undefined,
    applicationDate: formData.get("applicationDate") || undefined,
    issuingAuthority: formData.get("issuingAuthority") || undefined,
    followUpDate: formData.get("followUpDate") || undefined,
  });
  if (!parsed.success) return { error: "Choose a Mauza." };

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase.from("lpc_applications").insert({
    family_id: current.familyId,
    mauza_id: parsed.data.mauzaId,
    application_number: parsed.data.applicationNumber ?? null,
    applicant_name_as_recorded: parsed.data.applicantNameAsRecorded ?? null,
    application_date: parsed.data.applicationDate ?? null,
    issuing_authority: parsed.data.issuingAuthority ?? null,
    follow_up_date: parsed.data.followUpDate ?? null,
    status: "submitted",
    created_by: user.id,
    updated_by: user.id,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/revenue/lpc");
  return { error: null };
}

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["not_applied", "preparing", "submitted", "objection_or_query", "approved_issued", "rejected", "withdrawn", "unknown"]),
  certificateNumber: z.string().trim().max(100).optional(),
  issueDate: z.string().trim().max(20).optional(),
});

export async function updateLpcStatusAction(formData: FormData) {
  const parsed = statusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    certificateNumber: formData.get("certificateNumber") || undefined,
    issueDate: formData.get("issueDate") || undefined,
  });
  if (!parsed.success) return;

  const { supabase, current } = await requireEditorContext();
  // Only overwrite certificate fields when a value was actually entered —
  // never silently clear previously recorded certificate data.
  await supabase
    .from("lpc_applications")
    .update({
      status: parsed.data.status,
      last_status_checked_at: new Date().toISOString().slice(0, 10),
      ...(parsed.data.certificateNumber ? { certificate_number: parsed.data.certificateNumber } : {}),
      ...(parsed.data.issueDate ? { issue_date: parsed.data.issueDate } : {}),
    })
    .eq("id", parsed.data.id)
    .eq("family_id", current.familyId);

  revalidatePath("/app/revenue/lpc");
}
