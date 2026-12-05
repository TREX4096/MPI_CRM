"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { CreateFeedbackFormSchema, CreateFeedbackQuestionSchema } from "@/lib/validations/feedback";
import type { SimpleFormState } from "../../subjects/[id]/outcomes-actions";

export async function createFeedbackForm(
  programmeId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_PO_MANAGE);

  const parsed = CreateFeedbackFormSchema.safeParse({
    programmeId,
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    target: formData.get("target"),
    outcomeId: formData.get("outcomeId") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  if (parsed.data.target !== "NONE" && !parsed.data.outcomeId) {
    return {
      status: "error",
      fieldErrors: {},
      formError: "Pick which PO or PSO this survey is evidence for, or choose \"General feedback\".",
    };
  }

  const form = await prisma.feedbackForm.create({
    data: {
      programmeId,
      title: parsed.data.title,
      description: parsed.data.description || null,
      programmeOutcomeId: parsed.data.target === "PO" ? parsed.data.outcomeId : null,
      programmeSpecificOutcomeId: parsed.data.target === "PSO" ? parsed.data.outcomeId : null,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: "FEEDBACK_FORM_CREATE",
    module: "obe",
    entityType: "FeedbackForm",
    entityId: form.id,
  });

  revalidatePath(`/academic/programmes/${programmeId}`);
  return { status: "success" };
}

export async function createFeedbackQuestion(
  formId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_PO_MANAGE);

  const parsed = CreateFeedbackQuestionSchema.safeParse({
    formId,
    text: formData.get("text"),
    type: formData.get("type"),
    ratingScale: formData.get("ratingScale") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const question = await prisma.feedbackQuestion.create({
    data: {
      formId,
      text: parsed.data.text,
      type: parsed.data.type,
      ...(parsed.data.type === "rating"
        ? {
            options: {
              create: Array.from({ length: parsed.data.ratingScale ?? 5 }, (_, i) => ({
                label: String(i + 1),
                value: i + 1,
              })),
            },
          }
        : {}),
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: "FEEDBACK_QUESTION_CREATE",
    module: "obe",
    entityType: "FeedbackQuestion",
    entityId: question.id,
  });

  const form = await prisma.feedbackForm.findUniqueOrThrow({
    where: { id: formId },
    select: { programmeId: true },
  });
  if (form.programmeId) revalidatePath(`/academic/programmes/${form.programmeId}`);
  return { status: "success" };
}
