"use server";

import { revalidatePath } from "next/cache";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";
import { ALLOWED_DOCUMENT_MIME_TYPES, DOCUMENT_CATEGORIES, DOCUMENT_ENTITY_TYPES, MAX_DOCUMENT_SIZE_BYTES } from "@/lib/documents/constants";
import { sniffMimeType } from "@/lib/documents/sniff";

export type DocumentActionResult = { error: string | null };

const uploadSchema = z.object({
  category: z.enum(DOCUMENT_CATEGORIES),
  documentType: z.string().trim().max(200).optional(),
  documentNumber: z.string().trim().max(200).optional(),
  documentDate: z.string().trim().max(20).optional(),
  issuingAuthority: z.string().trim().max(300).optional(),
  language: z.string().trim().max(50).optional(),
  linkEntityType: z.enum(DOCUMENT_ENTITY_TYPES).optional(),
  linkEntityId: z.string().uuid().optional(),
});

export async function uploadDocumentAction(_prev: DocumentActionResult, formData: FormData): Promise<DocumentActionResult> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a file to upload." };
  }
  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return { error: `File is too large. Maximum size is ${Math.round(MAX_DOCUMENT_SIZE_BYTES / (1024 * 1024))} MB.` };
  }

  const parsed = uploadSchema.safeParse({
    category: formData.get("category"),
    documentType: formData.get("documentType") || undefined,
    documentNumber: formData.get("documentNumber") || undefined,
    documentDate: formData.get("documentDate") || undefined,
    issuingAuthority: formData.get("issuingAuthority") || undefined,
    language: formData.get("language") || undefined,
    linkEntityType: formData.get("linkEntityType") || undefined,
    linkEntityId: formData.get("linkEntityId") || undefined,
  });
  if (!parsed.success) {
    return { error: "Choose a valid document category." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const sniffed = sniffMimeType(bytes);
  if (!sniffed || !ALLOWED_DOCUMENT_MIME_TYPES.includes(sniffed)) {
    return { error: "Unsupported file type. Upload a PDF, JPEG, PNG, WEBP or TIFF." };
  }

  const checksum = createHash("sha256").update(bytes).digest("hex");

  const { supabase, current, user } = await requireEditorContext();

  const documentId = randomUUID();
  const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_").slice(-150);
  const storagePath = `${current.familyId}/${documentId}/${safeName}`;

  const { error: uploadError } = await supabase.storage.from("documents").upload(storagePath, bytes, {
    contentType: sniffed,
    upsert: false,
  });
  if (uploadError) {
    return { error: uploadError.message };
  }

  const { error: insertError } = await supabase.from("documents").insert({
    id: documentId,
    family_id: current.familyId,
    category: parsed.data.category,
    document_type: parsed.data.documentType ?? null,
    original_filename: file.name,
    storage_bucket: "documents",
    storage_path: storagePath,
    mime_type: sniffed,
    size_bytes: file.size,
    sha256_checksum: checksum,
    document_number: parsed.data.documentNumber ?? null,
    document_date: parsed.data.documentDate ?? null,
    issuing_authority: parsed.data.issuingAuthority ?? null,
    language: parsed.data.language ?? null,
    uploaded_by: user.id,
  });
  if (insertError) {
    await supabase.storage.from("documents").remove([storagePath]);
    return { error: insertError.message };
  }

  if (parsed.data.linkEntityType && parsed.data.linkEntityId) {
    await supabase.from("document_links").insert({
      family_id: current.familyId,
      document_id: documentId,
      entity_type: parsed.data.linkEntityType,
      entity_id: parsed.data.linkEntityId,
    });
  }

  revalidatePath("/app/documents");
  return { error: null };
}

const reviewSchema = z.object({
  documentId: z.string().uuid(),
  verificationStatus: z.enum(["verified", "rejected", "discrepancy_found"]),
  reviewNotes: z.string().trim().max(2000).optional(),
});

export async function reviewDocumentAction(_prev: DocumentActionResult, formData: FormData): Promise<DocumentActionResult> {
  const parsed = reviewSchema.safeParse({
    documentId: formData.get("documentId"),
    verificationStatus: formData.get("verificationStatus"),
    reviewNotes: formData.get("reviewNotes") || undefined,
  });
  if (!parsed.success) {
    return { error: "Choose a review outcome." };
  }

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase
    .from("documents")
    .update({
      verification_status: parsed.data.verificationStatus,
      review_notes: parsed.data.reviewNotes ?? null,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.documentId)
    .eq("family_id", current.familyId);
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/app/documents");
  return { error: null };
}

const linkSchema = z.object({
  documentId: z.string().uuid(),
  entityType: z.enum(DOCUMENT_ENTITY_TYPES),
  entityId: z.string().uuid(),
  relationshipLabel: z.string().trim().max(200).optional(),
});

export async function linkDocumentAction(_prev: DocumentActionResult, formData: FormData): Promise<DocumentActionResult> {
  const parsed = linkSchema.safeParse({
    documentId: formData.get("documentId"),
    entityType: formData.get("entityType"),
    entityId: formData.get("entityId"),
    relationshipLabel: formData.get("relationshipLabel") || undefined,
  });
  if (!parsed.success) {
    return { error: "Choose what to link this document to." };
  }

  const { supabase, current } = await requireEditorContext();
  const { error } = await supabase.from("document_links").insert({
    family_id: current.familyId,
    document_id: parsed.data.documentId,
    entity_type: parsed.data.entityType,
    entity_id: parsed.data.entityId,
    relationship_label: parsed.data.relationshipLabel ?? null,
  });
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/app/documents");
  return { error: null };
}
