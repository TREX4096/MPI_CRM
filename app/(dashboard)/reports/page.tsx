import Link from "next/link";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS } from "@/lib/permissions/constants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BackButton } from "@/components/navigation/back-button";
import { DownloadReportLink } from "@/components/academic/download-report-link";

export const metadata = { title: "Reports | MPI ERP" };

export default async function ReportsPage() {
  await requirePermission(PERMISSIONS.REPORTS_GENERATE);

  const [programmes, subjects] = await Promise.all([
    prisma.programme.findMany({
      where: { isActive: true },
      include: {
        outcomeFrameworkVersions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            programmeOutcomes: { include: { attainmentResults: { take: 1 } } },
            programmeSpecificOutcomes: { include: { attainmentResults: { take: 1 } } },
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.subject.findMany({
      where: { isActive: true },
      include: {
        programme: { include: { outcomeFrameworkVersions: { select: { id: true }, take: 1 } } },
        courseOutcomes: {
          include: { coAttainmentResults: { take: 1 }, justifications: { select: { id: true }, take: 1 } },
        },
      },
      orderBy: [{ programme: { name: "asc" } }, { code: "asc" }],
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton />
          <h1 className="mt-1 text-2xl font-semibold">Reports</h1>
          <p className="text-sm text-muted-foreground">
            Institution-wide attainment and mapping reports (PLAN.md section 30.7). Marks and
            attendance reports are available from each assessment/offering&apos;s own page.
          </p>
        </div>
        <DownloadReportLink href="/api/reports/institutional-obe" label="Institutional OBE Report" />
      </div>

      <div>
        <h2 className="mb-2 text-lg font-medium">Programme outcome attainment</h2>
        {programmes.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No programmes yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Programme</TableHead>
                <TableHead>PO attainment</TableHead>
                <TableHead>PSO attainment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {programmes.map((p) => {
                const version = p.outcomeFrameworkVersions[0];
                const hasPo = version?.programmeOutcomes.some((po) => po.attainmentResults.length > 0);
                const hasPso = version?.programmeSpecificOutcomes.some(
                  (pso) => pso.attainmentResults.length > 0,
                );
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      <Link href={`/academic/programmes/${p.id}`} className="hover:underline">
                        {p.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {hasPo ? (
                        <DownloadReportLink href={`/api/reports/po-attainment/${p.id}`} label="Download" />
                      ) : (
                        <span className="text-sm text-muted-foreground">Not calculated</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {hasPso ? (
                        <DownloadReportLink href={`/api/reports/pso-attainment/${p.id}`} label="Download" />
                      ) : (
                        <span className="text-sm text-muted-foreground">Not calculated</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <div>
        <h2 className="mb-2 text-lg font-medium">Course outcome attainment &amp; mapping</h2>
        {subjects.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No subjects yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Programme</TableHead>
                <TableHead>CO attainment</TableHead>
                <TableHead>CO-PO mapping</TableHead>
                <TableHead>CO-PSO mapping</TableHead>
                <TableHead>Improvement report</TableHead>
                <TableHead>Course file</TableHead>
                <TableHead>Bloom distribution</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subjects.map((s) => {
                const hasCoAttainment = s.courseOutcomes.some((co) => co.coAttainmentResults.length > 0);
                const hasFrameworkVersion = s.programme.outcomeFrameworkVersions.length > 0;
                const hasJustifications = s.courseOutcomes.some((co) => co.justifications.length > 0);
                const hasBloom = s.courseOutcomes.some((co) => co.bloomLevel !== null);
                return (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">
                      <Link href={`/academic/subjects/${s.id}`} className="hover:underline">
                        {s.code} — {s.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{s.programme.name}</TableCell>
                    <TableCell>
                      {hasCoAttainment ? (
                        <DownloadReportLink href={`/api/reports/co-attainment/${s.id}`} label="Download" />
                      ) : (
                        <span className="text-sm text-muted-foreground">Not calculated</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {hasFrameworkVersion ? (
                        <DownloadReportLink
                          href={`/api/reports/co-po-mapping/${s.id}?kind=PO`}
                          label="Download"
                        />
                      ) : (
                        <span className="text-sm text-muted-foreground">No framework version</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {hasFrameworkVersion ? (
                        <DownloadReportLink
                          href={`/api/reports/co-po-mapping/${s.id}?kind=PSO`}
                          label="Download"
                        />
                      ) : (
                        <span className="text-sm text-muted-foreground">No framework version</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {hasJustifications ? (
                        <DownloadReportLink
                          href={`/api/reports/improvement/${s.id}`}
                          label="Download"
                        />
                      ) : (
                        <span className="text-sm text-muted-foreground">None recorded</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <DownloadReportLink href={`/api/reports/course-file/${s.id}`} label="Download" />
                    </TableCell>
                    <TableCell>
                      {hasBloom ? (
                        <DownloadReportLink
                          href={`/api/reports/bloom-distribution/${s.id}`}
                          label="Download"
                        />
                      ) : (
                        <span className="text-sm text-muted-foreground">Not tagged</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
