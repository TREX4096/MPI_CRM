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

export const metadata = { title: "Semesters | MPI ERP" };

export default async function SemestersPage() {
  await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const semesters = await prisma.semester.findMany({
    include: {
      programme: true,
      session: true,
      _count: { select: { classSections: true, subjects: true } },
    },
    orderBy: [{ programme: { name: "asc" } }, { number: "asc" }],
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton />
        <h1 className="mt-1 text-2xl font-semibold">Semesters</h1>
        <p className="text-sm text-muted-foreground">
          Semesters are added from a programme&apos;s own page.
        </p>
      </div>

      {semesters.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No semesters yet. Open a programme to add one.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Programme</TableHead>
              <TableHead>Semester</TableHead>
              <TableHead>Session</TableHead>
              <TableHead>Sections</TableHead>
              <TableHead>Subjects</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {semesters.map((semester) => (
              <TableRow key={semester.id}>
                <TableCell>
                  <Link
                    href={`/academic/programmes/${semester.programmeId}`}
                    className="hover:underline"
                  >
                    {semester.programme.name}
                  </Link>
                </TableCell>
                <TableCell className="font-medium">
                  <Link href={`/academic/semesters/${semester.id}`} className="hover:underline">
                    {semester.name ?? `Semester ${semester.number}`}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">{semester.session.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {semester._count.classSections}
                </TableCell>
                <TableCell className="text-muted-foreground">{semester._count.subjects}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
