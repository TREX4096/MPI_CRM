"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { assertCanActOnSubject } from "@/lib/academic/faculty-scope";
import { uploadFile } from "@/lib/storage/files";
import type { SimpleFormState } from "./outcomes-actions";

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

export async function uploadStudyMaterial(
  subjectId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
  try {
    await assertCanActOnSubject(user, subjectId);
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError: error instanceof Error ? error.message : "Not authorized for this subject.",
    };
  }

  const title = String(formData.get("title") ?? "").trim();
  const file = formData.get("file");
  if (!title) {
    return { status: "error", fieldErrors: { title: ["Enter a title."] } };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", fieldErrors: {}, formError: "Choose a file to upload." };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { status: "error", fieldErrors: {}, formError: "File is larger than the 25MB limit." };
  }

  const storedFile = await uploadFile({
    pathPrefix: `study-materials/${subjectId}`,
    file,
    uploadedByUserId: user.id,
  });

  const material = await prisma.studyMaterial.create({
    data: { subjectId, title, fileId: storedFile.id },
  });

  await recordAuditLog({
    userId: user.id,
    action: "STUDY_MATERIAL_UPLOAD",
    module: "academic",
    entityType: "StudyMaterial",
    entityId: material.id,
  });

  revalidatePath(`/academic/subjects/${subjectId}`);
  return { status: "success" };
}

export async function deleteStudyMaterial(subjectId: string, materialId: string) {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
  await assertCanActOnSubject(user, subjectId);

  await prisma.studyMaterial.delete({ where: { id: materialId } });

  await recordAuditLog({
    userId: user.id,
    action: "STUDY_MATERIAL_DELETE",
    module: "academic",
    entityType: "StudyMaterial",
    entityId: materialId,
  });

  revalidatePath(`/academic/subjects/${subjectId}`);
}
