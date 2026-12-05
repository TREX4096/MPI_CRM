"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { assertCanActOnAssessment } from "@/lib/academic/faculty-scope";
import { createNotification } from "@/lib/notifications/create";
import { CreateAssignmentFormSchema, GradeAssignmentSubmissionSchema } from "@/lib/validations/assignment";
import { validateMarksObtained } from "@/lib/validations/marks";
import type { SimpleFormState } from "../../subjects/[id]/outcomes-actions";

export async function createAssignment(
  assessmentId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ASSESSMENT_CREATE);
  try {
    await assertCanActOnAssessment(user, assessmentId);
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError: error instanceof Error ? error.message : "Not authorized for this assessment.",
    };
  }

  const parsed = CreateAssignmentFormSchema.safeParse({
    assessmentId,
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    dueDate: formData.get("dueDate") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const assignment = await prisma.assignment.create({
    data: {
      assessmentId,
      title: parsed.data.title,
      description: parsed.data.description || null,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: "ASSIGNMENT_CREATE",
    module: "academic",
    entityType: "Assignment",
    entityId: assignment.id,
  });

  revalidatePath(`/academic/assessments/${assessmentId}`);
  return { status: "success" };
}

export async function gradeAssignmentSubmission(
  assessmentId: string,
  submissionId: string,
  formData: FormData,
) {
  const user = await requirePermission(PERMISSIONS.MARKS_ENTER);
  await assertCanActOnAssessment(user, assessmentId);

  const parsed = GradeAssignmentSubmissionSchema.parse({
    marksObtained: formData.get("marksObtained") || undefined,
    feedback: formData.get("feedback") || undefined,
  });

  if (parsed.marksObtained !== undefined) {
    const assessment = await prisma.assessment.findUniqueOrThrow({
      where: { id: assessmentId },
      select: { maxMarks: true },
    });
    const result = validateMarksObtained(String(parsed.marksObtained), Number(assessment.maxMarks));
    if (!result.valid) {
      throw new Error(result.error);
    }
  }

  const submission = await prisma.assignmentSubmission.update({
    where: { id: submissionId },
    data: {
      marksObtained: parsed.marksObtained ?? null,
      feedback: parsed.feedback || null,
    },
    include: { student: { select: { userId: true } } },
  });

  await recordAuditLog({
    userId: user.id,
    action: "ASSIGNMENT_SUBMISSION_GRADE",
    module: "academic",
    entityType: "AssignmentSubmission",
    entityId: submissionId,
  });

  if (submission.student.userId) {
    await createNotification({
      userId: submission.student.userId,
      type: "ASSIGNMENT_GRADED",
      title: "An assignment was graded",
      body: parsed.marksObtained !== undefined ? `Marks: ${parsed.marksObtained}` : undefined,
    });
  }

  revalidatePath(`/academic/assessments/${assessmentId}`);
}
