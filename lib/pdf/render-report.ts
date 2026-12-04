import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import type { DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";

/**
 * Generates the PDF, records GeneratedReport metadata + an audit log
 * entry (PLAN.md 22.3: "Store report metadata... Store source
 * calculation/version references"), and streams it back. The caller is
 * responsible for checking the requester's permission *before* calling
 * this -- there is no separate stored/public URL for a report to leak
 * from; it's generated fresh per authorized request (PLAN.md 22.3:
 * "Validate user access before generation and download").
 */
export async function streamPdfReport(params: {
  document: ReactElement<DocumentProps>;
  filename: string;
  reportType: string;
  generatedByUserId: string;
  sourceRunId?: string;
  parameters?: Record<string, unknown>;
}) {
  const buffer = await renderToBuffer(params.document);

  const report = await prisma.generatedReport.create({
    data: {
      reportType: params.reportType,
      generatedByUserId: params.generatedByUserId,
      sourceRunId: params.sourceRunId,
      parameters: params.parameters as object | undefined,
    },
  });

  await recordAuditLog({
    userId: params.generatedByUserId,
    action: "REPORT_GENERATE",
    module: "reports",
    entityType: "GeneratedReport",
    entityId: report.id,
    changeSummary: { reportType: params.reportType, filename: params.filename },
  });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${params.filename}"`,
    },
  });
}
