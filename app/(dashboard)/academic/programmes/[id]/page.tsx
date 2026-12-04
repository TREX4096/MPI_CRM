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
import { CreateSemesterDialog } from "@/components/academic/create-semester-dialog";
import { CreateFrameworkVersionDialog } from "@/components/academic/create-framework-version-dialog";
import { CreateOutcomeDialog } from "@/components/academic/create-outcome-dialog";
import { OutcomeStatusActions } from "@/components/academic/outcome-status-actions";
import { BackButton } from "@/components/navigation/back-button";
import {
  createProgrammeOutcome,
  createProgrammeSpecificOutcome,
  submitProgrammeOutcome,
  approveProgrammeOutcome,
  rejectProgrammeOutcome,
  submitProgrammeSpecificOutcome,
  approveProgrammeSpecificOutcome,
  rejectProgrammeSpecificOutcome,
} from "./outcomes-actions";

export const metadata = { title: "Programme | MPI ERP" };

export default async function ProgrammeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE,
    PERMISSIONS.OBE_PO_MANAGE,
  ]);
  const canManageProgramme = hasPermission(user, PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE);
  const canManageOutcomes = hasPermission(user, PERMISSIONS.OBE_PO_MANAGE);

  const { id } = await params;

  const programme = await prisma.programme.findUnique({
    where: { id },
    include: {
      department: true,
      semesters: {
        include: { session: true, _count: { select: { classSections: true } } },
        orderBy: { number: "asc" },
      },
      outcomeFrameworkVersions: {
        include: { programmeOutcomes: true, programmeSpecificOutcomes: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!programme) notFound();

  const sessions = await prisma.academicSession.findMany({
    orderBy: { startDate: "desc" },
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton fallbackHref="/academic/programmes" />
        <h1 className="mt-1 text-2xl font-semibold">{programme.name}</h1>
        <p className="text-sm text-muted-foreground">
          {programme.code} · {programme.programmeType}
          {programme.department ? ` · ${programme.department.name}` : ""}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Programme details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Duration</p>
            <p className="font-medium">
              {programme.durationYears ? `${programme.durationYears} years` : "Not set"}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Semester count</p>
            <p className="font-medium">{programme.semesterCount ?? "Not confirmed"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Award</p>
            <p className="font-medium">{programme.award ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Status</p>
            <Badge variant={programme.isActive ? "default" : "outline"}>
              {programme.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="semesters">
        <TabsList>
          <TabsTrigger value="semesters">Semesters</TabsTrigger>
          {canManageOutcomes || programme.outcomeFrameworkVersions.length > 0 ? (
            <TabsTrigger value="outcomes">Outcome Framework</TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="semesters" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Semesters</h2>
            {canManageProgramme ? (
              <CreateSemesterDialog
                programmeId={programme.id}
                sessions={sessions.map((s) => ({ id: s.id, label: s.name }))}
              />
            ) : null}
          </div>

          {sessions.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              Create an academic session first (Academic Years) before adding semesters.
            </p>
          ) : programme.semesters.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No semesters yet for this programme.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Semester</TableHead>
                  <TableHead>Session</TableHead>
                  <TableHead>Sections</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {programme.semesters.map((semester) => (
                  <TableRow key={semester.id}>
                    <TableCell className="font-medium">
                      <Link href={`/academic/semesters/${semester.id}`} className="hover:underline">
                        {semester.name ?? `Semester ${semester.number}`}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {semester.session.name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {semester._count.classSections}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        <TabsContent value="outcomes" className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Outcome framework versions</h2>
              <p className="text-sm text-muted-foreground">
                Versions this programme&apos;s approved PO/PSO set over time (PLAN.md 10.1).
              </p>
            </div>
            {canManageOutcomes ? (
              <CreateFrameworkVersionDialog
                programmeId={programme.id}
                sessions={sessions.map((s) => ({ id: s.id, label: s.name }))}
              />
            ) : null}
          </div>

          {programme.outcomeFrameworkVersions.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No outcome framework version yet. Create one to start adding Programme Outcomes and
              Programme Specific Outcomes.
            </p>
          ) : (
            programme.outcomeFrameworkVersions.map((version) => (
              <Card key={version.id}>
                <CardHeader>
                  <CardTitle className="text-base">{version.versionLabel}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-6">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">Programme Outcomes (PO)</h3>
                      {canManageOutcomes ? (
                        <CreateOutcomeDialog
                          kind="PO"
                          frameworkVersionId={version.id}
                          action={createProgrammeOutcome}
                        />
                      ) : null}
                    </div>
                    {version.programmeOutcomes.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No POs yet.</p>
                    ) : (
                      <ul className="flex flex-col gap-3">
                        {version.programmeOutcomes.map((po) => (
                          <li key={po.id} className="rounded-md border p-3">
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <p className="text-sm font-medium">{po.code}</p>
                                <p className="text-sm text-muted-foreground">{po.description}</p>
                              </div>
                              <OutcomeStatusActions
                                status={po.status}
                                canManage={canManageOutcomes}
                                onSubmit={submitProgrammeOutcome.bind(null, po.id)}
                                onApprove={approveProgrammeOutcome.bind(null, po.id)}
                                onReject={rejectProgrammeOutcome.bind(null, po.id)}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">Programme Specific Outcomes (PSO)</h3>
                      {canManageOutcomes ? (
                        <CreateOutcomeDialog
                          kind="PSO"
                          frameworkVersionId={version.id}
                          action={createProgrammeSpecificOutcome}
                        />
                      ) : null}
                    </div>
                    {version.programmeSpecificOutcomes.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No PSOs yet.</p>
                    ) : (
                      <ul className="flex flex-col gap-3">
                        {version.programmeSpecificOutcomes.map((pso) => (
                          <li key={pso.id} className="rounded-md border p-3">
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <p className="text-sm font-medium">{pso.code}</p>
                                <p className="text-sm text-muted-foreground">{pso.description}</p>
                              </div>
                              <OutcomeStatusActions
                                status={pso.status}
                                canManage={canManageOutcomes}
                                onSubmit={submitProgrammeSpecificOutcome.bind(null, pso.id)}
                                onApprove={approveProgrammeSpecificOutcome.bind(null, pso.id)}
                                onReject={rejectProgrammeSpecificOutcome.bind(null, pso.id)}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
