"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";

export type ActionResult = { error: string | null };

const schema = z.object({
  parcelId: z.string().uuid().optional(),
  receiptNumber: z.string().trim().max(100).optional(),
  financialYear: z.string().trim().max(20).optional(),
  paymentDate: z.string().trim().max(20).optional(),
  amount: z.coerce.number().nonnegative().optional(),
  payerNameAsRecorded: z.string().trim().max(300).optional(),
});

export async function addLandReceiptAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse({
    parcelId: formData.get("parcelId") || undefined,
    receiptNumber: formData.get("receiptNumber") || undefined,
    financialYear: formData.get("financialYear") || undefined,
    paymentDate: formData.get("paymentDate") || undefined,
    amount: formData.get("amount") || undefined,
    payerNameAsRecorded: formData.get("payerNameAsRecorded") || undefined,
  });
  if (!parsed.success) {
    return { error: "Check the receipt details." };
  }

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase.from("land_receipts").insert({
    family_id: current.familyId,
    parcel_id: parsed.data.parcelId ?? null,
    receipt_number: parsed.data.receiptNumber ?? null,
    financial_year: parsed.data.financialYear ?? null,
    payment_date: parsed.data.paymentDate ?? null,
    amount: parsed.data.amount ?? null,
    payer_name_as_recorded: parsed.data.payerNameAsRecorded ?? null,
    created_by: user.id,
  });
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/app/revenue/receipts");
  return { error: null };
}
