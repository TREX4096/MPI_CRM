"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";

export type ActionResult = { error: string | null };

const schema = z.object({
  caseNumber: z.string().trim().max(100).optional(),
  caseType: z.string().trim().max(200).optional(),
  courtName: z.string().trim().max(300).optional(),
  filingDate: z.string().trim().max(20).optional(),
  nextHearingDate: z.string().trim().max(20).optional(),
});

export async function addCourtCaseAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse({
    caseNumber: formData.get("caseNumber") || undefined,
    caseType: formData.get("caseType") || undefined,
    courtName: formData.get("courtName") || undefined,
    filingDate: formData.get("filingDate") || undefined,
    nextHearingDate: formData.get("nextHearingDate") || undefined,
  });
  if (!parsed.success) return { error: "Check the case details." };

  const { supabase, current, user } = await requireEditorContext();
  const { data, error } = await supabase
    .from("court_cases")
    .insert({
      family_id: current.familyId,
      case_number: parsed.data.caseNumber ?? null,
      case_type: parsed.data.caseType ?? null,
      court_name: parsed.data.courtName ?? null,
      filing_date: parsed.data.filingDate ?? null,
      next_hearing_date: parsed.data.nextHearingDate ?? null,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id")
    .single();
  if (error || !data) return { error: error?.message ?? "Could not create case." };

  revalidatePath("/app/legal/cases");
  return { error: null };
}

const statusSchema = z.object({
  id: z.string().uuid(),
  currentStatus: z.enum(["information_pending", "notice_received", "filed", "ongoing", "interim_order", "decided", "appeal_pending", "closed", "unknown"]),
});

export async function updateCaseStatusAction(formData: FormData) {
  const parsed = statusSchema.safeParse({ id: formData.get("id"), currentStatus: formData.get("currentStatus") });
  if (!parsed.success) return;

  const { supabase, current } = await requireEditorContext();
  await supabase.from("court_cases").update({ current_status: parsed.data.currentStatus }).eq("id", parsed.data.id).eq("family_id", current.familyId);

  revalidatePath("/app/legal/cases");
}

const linkParcelSchema = z.object({
  caseId: z.string().uuid(),
  parcelId: z.string().uuid(),
  natureOfInvolvement: z.string().trim().max(300).optional(),
});

export async function linkCaseParcelAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = linkParcelSchema.safeParse({
    caseId: formData.get("caseId"),
    parcelId: formData.get("parcelId"),
    natureOfInvolvement: formData.get("natureOfInvolvement") || undefined,
  });
  if (!parsed.success) return { error: "Choose a plot to link." };

  const { supabase, current } = await requireEditorContext();
  const { error } = await supabase.from("case_parcels").insert({
    family_id: current.familyId,
    case_id: parsed.data.caseId,
    parcel_id: parsed.data.parcelId,
    nature_of_involvement: parsed.data.natureOfInvolvement ?? null,
  });
  if (error) return { error: error.message };

  revalidatePath(`/app/legal/cases/${parsed.data.caseId}`);
  return { error: null };
}

const eventSchema = z.object({
  caseId: z.string().uuid(),
  eventDate: z.string().trim().max(20).optional(),
  eventType: z.string().trim().max(200).optional(),
  orderSummary: z.string().trim().max(2000).optional(),
  nextDate: z.string().trim().max(20).optional(),
});

export async function addCaseEventAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = eventSchema.safeParse({
    caseId: formData.get("caseId"),
    eventDate: formData.get("eventDate") || undefined,
    eventType: formData.get("eventType") || undefined,
    orderSummary: formData.get("orderSummary") || undefined,
    nextDate: formData.get("nextDate") || undefined,
  });
  if (!parsed.success) return { error: "Choose a case." };

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase.from("case_events").insert({
    family_id: current.familyId,
    case_id: parsed.data.caseId,
    event_date: parsed.data.eventDate ?? null,
    event_type: parsed.data.eventType ?? null,
    order_summary: parsed.data.orderSummary ?? null,
    next_date: parsed.data.nextDate ?? null,
    created_by: user.id,
  });
  if (error) return { error: error.message };

  if (parsed.data.nextDate) {
    await supabase.from("court_cases").update({ next_hearing_date: parsed.data.nextDate }).eq("id", parsed.data.caseId).eq("family_id", current.familyId);
  }

  revalidatePath(`/app/legal/cases/${parsed.data.caseId}`);
  return { error: null };
}
