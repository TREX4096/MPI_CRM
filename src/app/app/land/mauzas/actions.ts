"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminContext } from "@/lib/family/guard";

export type MauzaActionResult = { error: string | null };

const schema = z.object({
  name: z.string().trim().min(1).max(300),
  nameHi: z.string().trim().max(300).optional(),
  districtId: z.string().uuid(),
  anchalId: z.string().uuid(),
  halkaId: z.string().uuid().optional(),
  thanaNumber: z.string().trim().max(50).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function addMauzaAction(_prev: MauzaActionResult, formData: FormData): Promise<MauzaActionResult> {
  const parsed = schema.safeParse({
    name: formData.get("name"),
    nameHi: formData.get("nameHi") || undefined,
    districtId: formData.get("districtId"),
    anchalId: formData.get("anchalId"),
    halkaId: formData.get("halkaId") || undefined,
    thanaNumber: formData.get("thanaNumber") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { error: "Enter a Mauza name and choose a district and Anchal." };
  }

  const { supabase } = await requireAdminContext();
  const { error } = await supabase.from("mauzas").insert({
    name: parsed.data.name,
    name_hi: parsed.data.nameHi ?? null,
    district_id: parsed.data.districtId,
    anchal_id: parsed.data.anchalId,
    halka_id: parsed.data.halkaId ?? null,
    thana_number: parsed.data.thanaNumber ?? null,
    notes: parsed.data.notes ?? null,
    source: "manual entry",
  });
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/app/land/mauzas");
  return { error: null };
}
