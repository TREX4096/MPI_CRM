"use server";

import { revalidatePath } from "next/cache";
import { requirePermission, requireUser, hasPermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import {
  QuestionFormSchema,
  QuestionOutcomeMappingFormSchema,
} from "@/lib/validations/assessment";
import type { AssessmentParticipationStatus } from "@/lib/generated/prisma/enums";
import { assertCanActOnAssessment, assertCanActOnQuestion } from "@/lib/academic/faculty-scope";
import { validateMarksObtained } from "@/lib/validations/marks";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createQuestion(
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

  const parsed = QuestionFormSchema.safeParse({
    code: formData.get("code"),
    text: formData.get("text"),
    questionType: formData.get("questionType"),
    maxMarks: formData.get("maxMarks"),
    bloomLevel: formData.get("bloomLevel") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const assessment = await prisma.assessment.findUniqueOrThrow({
    where: { id: assessmentId },
    include: { subjectOffering: true },
  });

  let question;
  try {
    question = await prisma.question.create({
      data: {
        subjectId: assessment.subjectOffering.subjectId,
        assessmentId,
        code: parsed.data.code,
        text: parsed.data.text,
        questionType: parsed.data.questionType || null,
        maxMarks: parsed.data.maxMarks,
        bloomLevel: parsed.data.bloomLevel || null,
        createdByUserId: user.id,
      },
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A question with that code already exists for this subject."
          : "Could not create the question.",
    };
  }

  await recordAuditLog({
    userId: user.id,
    action: "QUESTION_CREATE",
    module: "assessment",
    entityType: "Question",
    entityId: question.id,
  });

  revalidatePath(`/academic/assessments/${assessmentId}`);
  return { status: "success" };
}

/** CO mapping with an explicit marks split, validated against the question's own max (PLAN.md 12.3). */
export async function mapQuestionToOutcome(
  assessmentId: string,
  questionId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
  try {
    await assertCanActOnQuestion(user, questionId);
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError: error instanceof Error ? error.message : "Not authorized for this question.",
    };
  }

  const parsed = QuestionOutcomeMappingFormSchema.safeParse({
    courseOutcomeId: formData.get("courseOutcomeId"),
    allocatedMarks: formData.get("allocatedMarks"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const [question, existingMappings] = await Promise.all([
    prisma.question.findUniqueOrThrow({ where: { id: questionId } }),
    prisma.questionOutcomeMapping.findMany({ where: { questionId } }),
  ]);

  const allocated = Number(parsed.data.allocatedMarks);
  const alreadyAllocated = existingMappings.reduce((sum, m) => sum + Number(m.allocatedMarks), 0);
  if (alreadyAllocated + allocated > Number(question.maxMarks)) {
    return {
      status: "error",
      fieldErrors: {},
      formError: `Allocated marks (${alreadyAllocated + allocated}) would exceed the question's maximum (${question.maxMarks}).`,
    };
  }

  try {
    const mapping = await prisma.questionOutcomeMapping.create({
      data: {
        questionId,
        courseOutcomeId: parsed.data.courseOutcomeId,
        allocatedMarks: parsed.data.allocatedMarks,
      },
    });
    await recordAuditLog({
      userId: user.id,
      action: "QUESTION_OUTCOME_MAPPING_CREATE",
      module: "obe",
      entityType: "QuestionOutcomeMapping",
      entityId: mapping.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "This question is already mapped to that course outcome."
          : "Could not map the question.",
    };
  }

  revalidatePath(`/academic/assessments/${assessmentId}`);
  return { status: "success" };
}

export async function publishAssessment(assessmentId: string) {
  const user = await requirePermission(PERMISSIONS.MARKS_PUBLISH);

  const assessment = await prisma.assessment.update({
    where: { id: assessmentId },
    data: { status: "APPROVED" },
  });

  await recordAuditLog({
    userId: user.id,
    action: "ASSESSMENT_PUBLISH",
    module: "assessment",
    entityType: "Assessment",
    entityId: assessment.id,
  });

  revalidatePath(`/academic/assessments/${assessmentId}`);
}

type MarksRow = {
  studentId: string;
  status: AssessmentParticipationStatus;
  questionMarks: Record<string, string>;
};

/**
 * Bulk-saves one assessment's marks grid. Validates per PLAN.md 12.4:
 * marks cannot be negative or exceed the question's max, and the student
 * must be enrolled in the assessment's subject offering. Once the
 * assessment is published (status APPROVED), every change here is an
 * audited correction and requires a reason.
 */
export async function saveAssessmentMarks(
  assessmentId: string,
  rows: MarksRow[],
  correctionReason?: string,
) {
  const user = await requireUser();
  if (!hasPermission(user, PERMISSIONS.MARKS_ENTER)) {
    throw new Error("You do not have permission to enter marks.");
  }
  await assertCanActOnAssessment(user, assessmentId);

  const assessment = await prisma.assessment.findUniqueOrThrow({
    where: { id: assessmentId },
    include: { questions: true },
  });
  const isPublished = assessment.status === "APPROVED";

  if (isPublished && !correctionReason?.trim()) {
    throw new Error("This assessment is published. Enter a reason for the correction.");
  }

  const questionMaxById = new Map(assessment.questions.map((q) => [q.id, Number(q.maxMarks)]));

  const enrolledStudentIds = new Set(
    (
      await prisma.studentEnrollment.findMany({
        where: { subjectOfferingId: assessment.subjectOfferingId },
        select: { studentId: true },
      })
    ).map((e) => e.studentId),
  );

  for (const row of rows) {
    if (!enrolledStudentIds.has(row.studentId)) {
      throw new Error("One of the students is not enrolled in this subject offering.");
    }

    for (const [questionId, rawMarks] of Object.entries(row.questionMarks)) {
      if (rawMarks === "") continue;
      const max = questionMaxById.get(questionId);
      if (max === undefined) continue;
      const result = validateMarksObtained(rawMarks, max);
      if (!result.valid) {
        throw new Error(result.error);
      }
    }
  }

  await prisma.$transaction(async (tx) => {
    for (const row of rows) {
      const totalMarks = Object.values(row.questionMarks)
        .filter((v) => v !== "")
        .reduce((sum, v) => sum + Number(v), 0);

      const studentAssessment = await tx.studentAssessment.upsert({
        where: { studentId_assessmentId: { studentId: row.studentId, assessmentId } },
        update: { status: row.status, totalMarks },
        create: { studentId: row.studentId, assessmentId, status: row.status, totalMarks },
      });

      for (const [questionId, rawMarks] of Object.entries(row.questionMarks)) {
        if (rawMarks === "") continue;
        await tx.studentQuestionMark.upsert({
          where: {
            studentAssessmentId_questionId: {
              studentAssessmentId: studentAssessment.id,
              questionId,
            },
          },
          update: {
            marksObtained: rawMarks,
            evaluatorUserId: user.id,
            correctionReason: isPublished ? correctionReason : null,
          },
          create: {
            studentAssessmentId: studentAssessment.id,
            questionId,
            marksObtained: rawMarks,
            evaluatorUserId: user.id,
            correctionReason: isPublished ? correctionReason : null,
          },
        });
      }
    }
  });

  await recordAuditLog({
    userId: user.id,
    action: isPublished ? "MARKS_CORRECTION" : "MARKS_ENTRY",
    module: "assessment",
    entityType: "Assessment",
    entityId: assessmentId,
    changeSummary: { studentsUpdated: rows.length, correctionReason: correctionReason ?? null },
  });

  revalidatePath(`/academic/assessments/${assessmentId}`);
}
