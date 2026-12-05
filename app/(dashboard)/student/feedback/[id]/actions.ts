"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { getOwnStudent } from "@/lib/academic/student-scope";
import { recordAuditLog } from "@/lib/logging/audit";

export async function submitFeedbackResponse(formId: string, formData: FormData) {
  const user = await requireUser();
  const student = await getOwnStudent(user);
  if (!student) {
    throw new Error("No student record is linked to your account.");
  }

  const existing = await prisma.feedbackResponse.findFirst({
    where: { formId, studentId: student.id },
  });
  if (existing) {
    throw new Error("You have already submitted this feedback form.");
  }

  const questions = await prisma.feedbackQuestion.findMany({
    where: { formId },
    include: { options: true },
  });

  const response = await prisma.feedbackResponse.create({
    data: { formId, studentId: student.id, respondentId: user.id },
  });

  for (const question of questions) {
    if (question.type === "rating") {
      const optionId = formData.get(`q_${question.id}`);
      if (typeof optionId === "string" && optionId) {
        await prisma.feedbackAnswer.create({
          data: { responseId: response.id, questionId: question.id, optionId },
        });
      }
    } else {
      const textValue = formData.get(`q_${question.id}`);
      if (typeof textValue === "string" && textValue.trim()) {
        await prisma.feedbackAnswer.create({
          data: { responseId: response.id, questionId: question.id, textValue: textValue.trim() },
        });
      }
    }
  }

  await recordAuditLog({
    userId: user.id,
    action: "FEEDBACK_RESPONSE_SUBMIT",
    module: "obe",
    entityType: "FeedbackResponse",
    entityId: response.id,
  });

  redirect("/student/feedback");
}
