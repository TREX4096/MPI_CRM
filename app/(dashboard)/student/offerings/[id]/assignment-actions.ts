"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { assertStudentEnrolledInOffering } from "@/lib/academic/student-scope";
import { uploadFile } from "@/lib/storage/files";
import type { SimpleFormState } from "@/app/(dashboard)/academic/subjects/[id]/outcomes-actions";

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

export async function submitAssignment(
  offeringId: string,
  assignmentId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requireUser();
  const student = await assertStudentEnrolledInOffering(user, offeringId);

  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    include: { assessment: true },
  });
  if (!assignment || assignment.assessment?.subjectOfferingId !== offeringId) {
    return { status: "error", fieldErrors: {}, formError: "This assignment is not available." };
  }

  const existingSubmission = await prisma.assignmentSubmission.findUnique({
    where: { assignmentId_studentId: { assignmentId, studentId: student.id } },
  });
  if (existingSubmission?.marksObtained !== null && existingSubmission?.marksObtained !== undefined) {
    return {
      status: "error",
      fieldErrors: {},
      formError: "This submission has already been graded and can no longer be replaced.",
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", fieldErrors: {}, formError: "Choose a file to submit." };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { status: "error", fieldErrors: {}, formError: "File is larger than the 25MB limit." };
  }

  const storedFile = await uploadFile({
    pathPrefix: `assignment-submissions/${assignmentId}/${student.id}`,
    file,
    uploadedByUserId: user.id,
  });

  await prisma.assignmentSubmission.upsert({
    where: { assignmentId_studentId: { assignmentId, studentId: student.id } },
    update: { fileId: storedFile.id, submittedAt: new Date() },
    create: { assignmentId, studentId: student.id, fileId: storedFile.id },
  });

  await recordAuditLog({
    userId: user.id,
    action: "ASSIGNMENT_SUBMIT",
    module: "academic",
    entityType: "AssignmentSubmission",
    entityId: assignmentId,
  });

  revalidatePath(`/student/offerings/${offeringId}`);
  return { status: "success" };
}
