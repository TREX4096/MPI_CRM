import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreateOfferingDialog } from "@/components/academic/create-offering-dialog";
import { CreateCourseOutcomeDialog } from "@/components/academic/create-course-outcome-dialog";
import { OutcomeStatusActions } from "@/components/academic/outcome-status-actions";
import { NewCoVersionButton } from "@/components/academic/new-co-version-button";
import { MappingMatrix } from "@/components/academic/mapping-matrix";
import { CalculateCoAttainmentForm } from "@/components/academic/calculate-co-attainment-form";
import { RunActionButton } from "@/components/academic/run-action-button";
import { BackButton } from "@/components/navigation/back-button";
import {
  submitCourseOutcome,
  approveCourseOutcome,
  rejectCourseOutcome,
  createNewCourseOutcomeVersion,
  setCoPoMapping,
  setCoPsoMapping,
} from "./outcomes-actions";
import { calculateCoAttainment, approveCoAttainmentResult } from "./attainment-actions";
import { assertCanActOnSubject } from "@/lib/academic/faculty-scope";
import { DownloadReportLink } from "@/components/academic/download-report-link";

export const metadata = { title: "Subject | MPI ERP" };

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
    PERMISSIONS.OBE_CO_MANAGE,
    PERMISSIONS.OBE_MAPPING_MANAGE,
    PERMISSIONS.OBE_ATTAINMENT_CALCULATE,
    PERMISSIONS.OBE_ATTAINMENT_APPROVE,
  ]);
  const canManageSubject = hasPermission(user, PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);
  const canManageCOs = hasPermission(user, PERMISSIONS.OBE_CO_MANAGE);
  const canManageMapping = hasPermission(user, PERMISSIONS.OBE_MAPPING_MANAGE);
  const canCalculateAttainment = hasPermission(user, PERMISSIONS.OBE_ATTAINMENT_CALCULATE);
  const canApproveAttainment = hasPermission(user, PERMISSIONS.OBE_ATTAINMENT_APPROVE);

  const { id } = await params;

  // See lib/academic/faculty-scope.ts -- Faculty can only open subjects
  // they're actually assigned to (PLAN.md Phase 6).
  try {
    await assertCanActOnSubject(user, id);
  } catch {
    notFound();
  }

  const subject = await prisma.subject.findUnique({
    where: { id },
    include: {
      programme: true,
      semester: { include: { classSections: true } },
      subjectType: true,
      offerings: {
        include: {
          session: true,
          section: true,
          _count: { select: { facultyAssignments: true, studentEnrollments: true } },
        },
        orderBy: { session: { startDate: "desc" } },
      },
      courseOutcomes: {
        include: {
          nextVersion: { select: { id: true } },
          poMappings: true,
          psoMappings: true,
          coAttainmentResults: {
            include: { run: { include: { attainmentPolicyVersion: true } } },
            orderBy: { createdAt: "desc" },
            take: 5,
          },
        },
        orderBy: [{ code: "asc" }, { version: "desc" }],
      },
    },
  });
  if (!subject) notFound();

  const sessions = await prisma.academicSession.findMany({ orderBy: { startDate: "desc" } });

  const latestFrameworkVersion = await prisma.outcomeFrameworkVersion.findFirst({
    where: { programmeId: subject.programmeId },
    include: { programmeOutcomes: true, programmeSpecificOutcomes: true },
    orderBy: { createdAt: "desc" },
  });

  const coCellValuesPo: Record<string, number> = {};
  const coCellValuesPso: Record<string, number> = {};
  for (const co of subject.courseOutcomes) {
    for (const mapping of co.poMappings) {
      coCellValuesPo[`${co.id}:${mapping.programmeOutcomeId}`] = mapping.strength;
    }
    for (const mapping of co.psoMappings) {
      coCellValuesPso[`${co.id}:${mapping.programmeSpecificOutcomeId}`] = mapping.strength;
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton fallbackHref="/academic/subjects" />
        <h1 className="mt-1 text-2xl font-semibold">{subject.name}</h1>
        <p className="text-sm text-muted-foreground">
          {subject.code} ·{" "}
          <Link href={`/academic/programmes/${subject.programmeId}`} className="hover:underline">
            {subject.programme.name}
          </Link>
          {subject.semester ? ` · ${subject.semester.name ?? `Semester ${subject.semester.number}`}` : ""}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Type</p>
            <p className="font-medium">{subject.subjectType?.name ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Credits</p>
            <p className="font-medium">{subject.credits?.toString() ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Lecture / Tutorial / Practical</p>
            <p className="font-medium">
              {subject.lectureHours ?? 0} / {subject.tutorialHours ?? 0} /{" "}
              {subject.practicalHours ?? 0}
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="offerings">
        <TabsList>
          <TabsTrigger value="offerings">Offerings</TabsTrigger>
          {canManageCOs || subject.courseOutcomes.length > 0 ? (
            <TabsTrigger value="outcomes">Course Outcomes</TabsTrigger>
          ) : null}
          {canManageMapping || subject.courseOutcomes.length > 0 ? (
            <TabsTrigger value="mapping">CO-PO / CO-PSO Mapping</TabsTrigger>
          ) : null}
          {canCalculateAttainment || subject.courseOutcomes.some((co) => co.coAttainmentResults.length > 0) ? (
            <TabsTrigger value="attainment">Attainment</TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="offerings" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Offerings</h2>
            {canManageSubject ? (
              <CreateOfferingDialog
                subjectId={subject.id}
                sessions={sessions.map((s) => ({ id: s.id, label: s.name }))}
                sections={(subject.semester?.classSections ?? []).map((s) => ({
                  id: s.id,
                  name: s.name,
                }))}
              />
            ) : null}
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">
            An offering is this subject actually run in one session (and optionally one
            section) — faculty are assigned and students are enrolled against a specific
            offering.
          </p>

          {subject.offerings.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No offerings yet. Add one for the session this subject is being taught in.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Faculty</TableHead>
                  <TableHead>Students enrolled</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subject.offerings.map((offering) => (
                  <TableRow key={offering.id}>
                    <TableCell className="font-medium">
                      <Link href={`/academic/offerings/${offering.id}`} className="hover:underline">
                        {offering.session.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {offering.section?.name ?? "All"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {offering._count.facultyAssignments}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {offering._count.studentEnrollments}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        <TabsContent value="outcomes" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Course Outcomes</h2>
            {canManageCOs ? <CreateCourseOutcomeDialog subjectId={subject.id} /> : null}
          </div>

          {subject.courseOutcomes.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No course outcomes yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {subject.courseOutcomes.map((co) => (
                <li key={co.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">
                        {co.code}{" "}
                        <span className="font-normal text-muted-foreground">v{co.version}</span>
                        {co.bloomLevel ? (
                          <Badge variant="outline" className="ml-2">
                            {co.bloomLevel}
                          </Badge>
                        ) : null}
                      </p>
                      <p className="text-sm text-muted-foreground">{co.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <OutcomeStatusActions
                        status={co.status}
                        canManage={canManageCOs}
                        onSubmit={submitCourseOutcome.bind(null, co.id)}
                        onApprove={approveCourseOutcome.bind(null, co.id)}
                        onReject={rejectCourseOutcome.bind(null, co.id)}
                      />
                      {canManageCOs && co.status === "APPROVED" && !co.nextVersion ? (
                        <NewCoVersionButton
                          onCreate={createNewCourseOutcomeVersion.bind(null, co.id)}
                        />
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="mapping" className="flex flex-col gap-6">
          {!latestFrameworkVersion ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              This programme has no outcome framework version yet. Create one on the{" "}
              <Link href={`/academic/programmes/${subject.programmeId}`} className="underline">
                programme&apos;s page
              </Link>{" "}
              before mapping COs to POs/PSOs.
            </p>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">CO-PO Mapping</h2>
                    <p className="text-sm text-muted-foreground">
                      Against {latestFrameworkVersion.versionLabel}. 0 = none, 1 = low, 2 = medium,
                      3 = high (PLAN.md 11.1).
                    </p>
                  </div>
                  <DownloadReportLink href={`/api/reports/co-po-mapping/${subject.id}?kind=PO`} />
                </div>
                <div className="mt-2">
                  <MappingMatrix
                    rows={subject.courseOutcomes.map((co) => ({ id: co.id, code: co.code }))}
                    columns={latestFrameworkVersion.programmeOutcomes.map((po) => ({
                      id: po.id,
                      code: po.code,
                    }))}
                    cellValues={coCellValuesPo}
                    canEdit={canManageMapping}
                    onSetCell={async (rowId, columnId, strength) => {
                      "use server";
                      await setCoPoMapping(subject.id, rowId, columnId, strength);
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">CO-PSO Mapping</h2>
                  <DownloadReportLink href={`/api/reports/co-po-mapping/${subject.id}?kind=PSO`} />
                </div>
                <div className="mt-2">
                  <MappingMatrix
                    rows={subject.courseOutcomes.map((co) => ({ id: co.id, code: co.code }))}
                    columns={latestFrameworkVersion.programmeSpecificOutcomes.map((pso) => ({
                      id: pso.id,
                      code: pso.code,
                    }))}
                    cellValues={coCellValuesPso}
                    canEdit={canManageMapping}
                    onSetCell={async (rowId, columnId, strength) => {
                      "use server";
                      await setCoPsoMapping(subject.id, rowId, columnId, strength);
                    }}
                  />
                </div>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="attainment" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">CO Direct Attainment</h2>
            <div className="flex items-center gap-2">
              {subject.courseOutcomes.some((co) => co.coAttainmentResults.length > 0) ? (
                <DownloadReportLink href={`/api/reports/co-attainment/${subject.id}`} />
              ) : null}
              {canCalculateAttainment ? (
                <CalculateCoAttainmentForm
                  sessions={[...new Map(subject.offerings.map((o) => [o.session.id, o.session])).values()].map(
                    (s) => ({ id: s.id, label: s.name }),
                  )}
                  onCalculate={async (sessionId) => {
                    "use server";
                    await calculateCoAttainment(subject.id, sessionId);
                  }}
                />
              ) : null}
            </div>
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">
            Only approved course outcomes are calculated. Formula: PLAN.md 14.2 (eligible students
            meeting the target / eligible assessed students). Policy values shown are whatever the
            programme&apos;s approved attainment policy specifies — manage that on the
            programme&apos;s page.
          </p>

          {subject.courseOutcomes.every((co) => co.coAttainmentResults.length === 0) ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No attainment calculated yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {subject.courseOutcomes
                .filter((co) => co.coAttainmentResults.length > 0)
                .map((co) => (
                  <li key={co.id} className="rounded-md border p-3">
                    <p className="text-sm font-medium">
                      {co.code} <span className="font-normal text-muted-foreground">v{co.version}</span>
                    </p>
                    <ul className="mt-2 flex flex-col gap-2">
                      {co.coAttainmentResults.map((result) => (
                        <li
                          key={result.id}
                          className="flex items-center justify-between gap-4 rounded border p-2 text-sm"
                        >
                          <div>
                            <p>
                              <span className="font-medium">
                                {result.achievementPercent.toString()}%
                              </span>{" "}
                              — Level {result.attainmentLevel} · Policy{" "}
                              {result.run.attainmentPolicyVersion.versionLabel}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {result.createdAt.toLocaleString()}
                              {result.run.isStale ? " · superseded by a newer calculation" : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {result.run.isStale ? <Badge variant="outline">Stale</Badge> : null}
                            <Badge variant={result.approvalState === "APPROVED" ? "default" : "secondary"}>
                              {result.approvalState}
                            </Badge>
                            {canApproveAttainment && result.approvalState !== "APPROVED" ? (
                              <RunActionButton
                                label="Approve"
                                successMessage="Attainment result approved."
                                onRun={approveCoAttainmentResult.bind(null, subject.id, result.id)}
                              />
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
