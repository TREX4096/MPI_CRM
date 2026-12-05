import "server-only";
import { randomUUID } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { prisma } from "@/lib/prisma/client";

/** Single private bucket for every uploaded academic file (PLAN.md section 28). */
export const FILES_BUCKET = "institution-files";

let bucketEnsured = false;

async function ensureBucket() {
  if (bucketEnsured) return;
  const supabase = createAdminClient();
  const { data } = await supabase.storage.getBucket(FILES_BUCKET);
  if (!data) {
    await supabase.storage.createBucket(FILES_BUCKET, { public: false });
  }
  bucketEnsured = true;
}

/**
 * Uploads a file to Storage and records it in `StoredFile`. Access control
 * is never Storage's own RLS here -- every caller already ran its own
 * permission check before calling this, and downloads only ever happen
 * through a short-lived signed URL handed out by a route that re-checks
 * permission (see getSignedFileUrl).
 */
export async function uploadFile({
  pathPrefix,
  file,
  uploadedByUserId,
}: {
  pathPrefix: string;
  file: File;
  uploadedByUserId: string;
}) {
  await ensureBucket();
  const supabase = createAdminClient();

  const objectPath = `${pathPrefix}/${randomUUID()}-${file.name}`;
  const { error } = await supabase.storage
    .from(FILES_BUCKET)
    .upload(objectPath, await file.arrayBuffer(), {
      contentType: file.type || "application/octet-stream",
    });
  if (error) throw new Error(`Upload failed: ${error.message}`);

  return prisma.storedFile.create({
    data: {
      bucket: FILES_BUCKET,
      objectPath,
      originalFileName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      uploadedByUserId,
    },
  });
}

export async function getSignedFileUrl(storedFile: { bucket: string; objectPath: string }) {
  const supabase = createAdminClient();
  const { data, error } = await supabase.storage
    .from(storedFile.bucket)
    .createSignedUrl(storedFile.objectPath, 60);
  if (error || !data) throw new Error("Could not create a download link for this file.");
  return data.signedUrl;
}
