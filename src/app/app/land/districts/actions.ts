"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminContext } from "@/lib/family/guard";
import { requireFamilyContext } from "@/lib/family/context";

export type GeoActionResult = { error: string | null };

async function getBiharStateId() {
  const { supabase } = await requireFamilyContext();
  const { data } = await supabase.from("states").select("id").eq("code", "BR").single();
  return data?.id as string | undefined;
}

const nameSchema = z.object({ name: z.string().trim().min(1).max(300) });

export async function addDistrictAction(_prev: GeoActionResult, formData: FormData): Promise<GeoActionResult> {
  const parsed = nameSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: "Enter a district name." };

  const { supabase } = await requireAdminContext();
  const stateId = await getBiharStateId();
  if (!stateId) return { error: "Bihar reference state is missing. Check the seed data." };

  const { error } = await supabase.from("districts").insert({ state_id: stateId, name: parsed.data.name, source: "manual entry" });
  if (error) return { error: error.message };

  revalidatePath("/app/land/districts");
  return { error: null };
}

const subdivisionSchema = z.object({ name: z.string().trim().min(1).max(300), districtId: z.string().uuid() });

export async function addSubdivisionAction(_prev: GeoActionResult, formData: FormData): Promise<GeoActionResult> {
  const parsed = subdivisionSchema.safeParse({ name: formData.get("name"), districtId: formData.get("districtId") });
  if (!parsed.success) return { error: "Enter a subdivision name and choose a district." };

  const { supabase } = await requireAdminContext();
  const { error } = await supabase.from("subdivisions").insert({ district_id: parsed.data.districtId, name: parsed.data.name });
  if (error) return { error: error.message };

  revalidatePath("/app/land/districts");
  return { error: null };
}

const anchalSchema = z.object({
  name: z.string().trim().min(1).max(300),
  districtId: z.string().uuid(),
  subdivisionId: z.string().uuid().optional(),
});

export async function addAnchalAction(_prev: GeoActionResult, formData: FormData): Promise<GeoActionResult> {
  const parsed = anchalSchema.safeParse({
    name: formData.get("name"),
    districtId: formData.get("districtId"),
    subdivisionId: formData.get("subdivisionId") || undefined,
  });
  if (!parsed.success) return { error: "Enter an Anchal name and choose a district." };

  const { supabase } = await requireAdminContext();
  const { error } = await supabase.from("anchals").insert({
    district_id: parsed.data.districtId,
    subdivision_id: parsed.data.subdivisionId ?? null,
    name: parsed.data.name,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/land/districts");
  return { error: null };
}

const halkaSchema = z.object({ name: z.string().trim().min(1).max(300), anchalId: z.string().uuid() });

export async function addHalkaAction(_prev: GeoActionResult, formData: FormData): Promise<GeoActionResult> {
  const parsed = halkaSchema.safeParse({ name: formData.get("name"), anchalId: formData.get("anchalId") });
  if (!parsed.success) return { error: "Enter a Halka name and choose an Anchal." };

  const { supabase } = await requireAdminContext();
  const { error } = await supabase.from("halkas").insert({ anchal_id: parsed.data.anchalId, name: parsed.data.name });
  if (error) return { error: error.message };

  revalidatePath("/app/land/districts");
  return { error: null };
}
