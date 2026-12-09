"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CURRENT_FAMILY_COOKIE, getFamilyContext } from "./context";

export type ActionResult = { error: string } | { error: null };

const createFamilySchema = z.object({
  name: z.string().trim().min(2).max(200),
  language: z.enum(["en", "hi"]).default("en"),
});

export async function createFamilyAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = createFamilySchema.safeParse({
    name: formData.get("name"),
    language: formData.get("language") ?? "en",
  });
  if (!parsed.success) {
    return { error: "Enter a family workspace name of at least 2 characters." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_family_with_owner", {
    family_name: parsed.data.name,
    language_code: parsed.data.language,
  });
  if (error || !data) {
    return { error: error?.message ?? "Could not create family workspace." };
  }

  const cookieStore = await cookies();
  cookieStore.set(CURRENT_FAMILY_COOKIE, data, { path: "/", maxAge: 31536000, sameSite: "lax" });
  redirect("/app");
}

export async function switchFamilyAction(formData: FormData) {
  const familyId = formData.get("familyId");
  if (typeof familyId !== "string" || familyId.length === 0) {
    return;
  }

  // Only ever allow switching to a family the user actually has an active
  // membership in — never trust the posted id alone.
  const { activeMemberships } = await getFamilyContext();
  if (!activeMemberships.some((m) => m.familyId === familyId)) {
    return;
  }

  const cookieStore = await cookies();
  cookieStore.set(CURRENT_FAMILY_COOKIE, familyId, { path: "/", maxAge: 31536000, sameSite: "lax" });
  redirect("/app");
}
