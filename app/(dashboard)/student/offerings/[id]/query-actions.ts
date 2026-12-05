"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { assertStudentEnrolledInOffering } from "@/lib/academic/student-scope";
import { AskQuerySchema } from "@/lib/validations/query";
import type { SimpleFormState } from "@/app/(dashboard)/academic/subjects/[id]/outcomes-actions";

export async function askQuery(
  offeringId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requireUser();
  const student = await assertStudentEnrolledInOffering(user, offeringId);

  const parsed = AskQuerySchema.safeParse({ message: formData.get("message") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const query = await prisma.studentQuery.create({
    data: { studentId: student.id, subjectOfferingId: offeringId, message: parsed.data.message },
  });

  await recordAuditLog({
    userId: user.id,
    action: "STUDENT_QUERY_ASK",
    module: "academic",
    entityType: "StudentQuery",
    entityId: query.id,
  });

  revalidatePath(`/student/offerings/${offeringId}`);
  return { status: "success" };
}
