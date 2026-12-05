"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { assertCanActOnOffering } from "@/lib/academic/faculty-scope";
import { createNotification } from "@/lib/notifications/create";
import { RespondQuerySchema } from "@/lib/validations/query";

export async function respondToQuery(offeringId: string, queryId: string, formData: FormData) {
  const user = await requireUser();
  await assertCanActOnOffering(user, offeringId);

  const { response } = RespondQuerySchema.parse({ response: formData.get("response") });

  const query = await prisma.studentQuery.update({
    where: { id: queryId },
    data: { response, respondedByUserId: user.id, respondedAt: new Date() },
    include: { student: { select: { userId: true } } },
  });

  await recordAuditLog({
    userId: user.id,
    action: "STUDENT_QUERY_RESPOND",
    module: "academic",
    entityType: "StudentQuery",
    entityId: queryId,
  });

  if (query.student.userId) {
    await createNotification({
      userId: query.student.userId,
      type: "QUERY_ANSWERED",
      title: "Your question was answered",
      linkPath: `/student/offerings/${offeringId}`,
    });
  }

  revalidatePath(`/academic/offerings/${offeringId}`);
}
