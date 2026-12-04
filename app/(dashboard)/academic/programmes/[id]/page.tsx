import Link from "next/link";
import { notFound } from "next/navigation";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CreateSemesterDialog } from "@/components/academic/create-semester-dialog";
import { BackButton } from "@/components/navigation/back-button";

export const metadata = { title: "Programme | MPI ERP" };

export default async function ProgrammeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission(PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE);
  const { id } = await params;

  const programme = await prisma.programme.findUnique({
    where: { id },
    include: {
      department: true,
      semesters: {
        include: { session: true, _count: { select: { classSections: true } } },
        orderBy: { number: "asc" },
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
            <p className="font-medium">
              {programme.semesterCount ?? "Not confirmed"}
            </p>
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

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Semesters</h2>
        <CreateSemesterDialog
          programmeId={programme.id}
          sessions={sessions.map((s) => ({ id: s.id, label: s.name }))}
        />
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
                <TableCell className="text-muted-foreground">{semester.session.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {semester._count.classSections}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
