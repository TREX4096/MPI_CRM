"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";
import { sniffMimeType } from "@/lib/documents/sniff";

export type ActionResult = { error: string | null };

const ALLOWED_MAP_IMAGE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/tiff"];
const MAX_MAP_IMAGE_BYTES = 25 * 1024 * 1024;

const mapSheetSchema = z.object({
  mauzaId: z.string().uuid(),
  surveyType: z.string().trim().max(100).optional(),
  surveyYear: z.string().trim().max(20).optional(),
  sheetNumber: z.string().trim().max(100).optional(),
});

export async function addMapSheetAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const file = formData.get("file");
  const parsed = mapSheetSchema.safeParse({
    mauzaId: formData.get("mauzaId"),
    surveyType: formData.get("surveyType") || undefined,
    surveyYear: formData.get("surveyYear") || undefined,
    sheetNumber: formData.get("sheetNumber") || undefined,
  });
  if (!parsed.success) return { error: "Choose a Mauza." };

  const { supabase, current, user } = await requireEditorContext();

  let imageStoragePath: string | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_MAP_IMAGE_BYTES) return { error: "File is too large (max 25 MB)." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const sniffed = sniffMimeType(bytes);
    if (!sniffed || !ALLOWED_MAP_IMAGE_TYPES.includes(sniffed)) {
      return { error: "Unsupported file type. Upload a PDF, JPEG, PNG or TIFF scan." };
    }
    const sheetId = randomUUID();
    const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_").slice(-150);
    imageStoragePath = `${current.familyId}/${sheetId}/${safeName}`;
    const { error: uploadError } = await supabase.storage.from("maps").upload(imageStoragePath, bytes, { contentType: sniffed });
    if (uploadError) return { error: uploadError.message };
  }

  const { error } = await supabase.from("map_sheets").insert({
    family_id: current.familyId,
    mauza_id: parsed.data.mauzaId,
    survey_type: parsed.data.surveyType ?? null,
    survey_year: parsed.data.surveyYear ?? null,
    sheet_number: parsed.data.sheetNumber ?? null,
    image_storage_path: imageStoragePath,
    created_by: user.id,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/maps");
  return { error: null };
}

const geometrySchema = z.object({
  parcelId: z.string().uuid(),
  geometrySource: z.enum(["user_supplied", "georeferenced_scan", "approximate_point", "derived", "unknown"]),
  geojsonText: z.string().trim().min(2),
  accuracyMeters: z.coerce.number().positive().optional(),
});

export async function addParcelGeometryAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = geometrySchema.safeParse({
    parcelId: formData.get("parcelId"),
    geometrySource: formData.get("geometrySource"),
    geojsonText: formData.get("geojsonText"),
    accuracyMeters: formData.get("accuracyMeters") || undefined,
  });
  if (!parsed.success) return { error: "Choose a plot and paste valid GeoJSON." };

  let geojson: unknown;
  try {
    geojson = JSON.parse(parsed.data.geojsonText);
  } catch {
    return { error: "That is not valid JSON/GeoJSON." };
  }
  if (typeof geojson !== "object" || geojson === null || !("type" in geojson)) {
    return { error: "That does not look like a GeoJSON geometry or feature." };
  }

  const { supabase, current } = await requireEditorContext();
  const { error } = await supabase.from("parcel_geometries").insert({
    family_id: current.familyId,
    parcel_id: parsed.data.parcelId,
    geometry_geojson: geojson as never,
    geometry_source: parsed.data.geometrySource,
    accuracy_meters: parsed.data.accuracyMeters ?? null,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/maps");
  return { error: null };
}
