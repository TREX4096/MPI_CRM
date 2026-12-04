import "server-only";
import { prisma } from "@/lib/prisma/client";
import type { Prisma } from "@/lib/generated/prisma/client";

/**
 * Append-only audit event (PLAN.md section 24). Never expose an update or
 * delete path for AuditLog to application code.
 */
export async function recordAuditLog(params: {
  userId?: string | null;
  institutionId?: string | null;
  action: string;
  module: string;
  entityType?: string;
  entityId?: string;
  changeSummary?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      userId: params.userId ?? null,
      institutionId: params.institutionId ?? null,
      action: params.action,
      module: params.module,
      entityType: params.entityType,
      entityId: params.entityId,
      changeSummary: params.changeSummary as Prisma.InputJsonValue | undefined,
    },
  });
}
