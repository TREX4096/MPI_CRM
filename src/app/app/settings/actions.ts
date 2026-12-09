"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminContext } from "@/lib/family/guard";

export type SettingsActionResult = { error: string | null };

const schema = z.object({
  name: z.string().trim().min(2).max(200),
  defaultLanguage: z.enum(["en", "hi"]),
});

export async function updateFamilySettingsAction(_prev: SettingsActionResult, formData: FormData): Promise<SettingsActionResult> {
  const parsed = schema.safeParse({
    name: formData.get("name"),
    defaultLanguage: formData.get("defaultLanguage"),
  });
  if (!parsed.success) {
    return { error: "Enter a valid workspace name and language." };
  }

  const { supabase, current } = await requireAdminContext();
  const { error } = await supabase
    .from("families")
    .update({ name: parsed.data.name, default_language: parsed.data.defaultLanguage })
    .eq("id", current.familyId);
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/app/settings");
  return { error: null };
}
