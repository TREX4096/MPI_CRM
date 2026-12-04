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
import { CreateDepartmentDialog } from "@/components/academic/create-department-dialog";
import { ActiveToggle } from "@/components/academic/active-toggle";
import { BackButton } from "@/components/navigation/back-button";
import { toggleDepartmentActive } from "./actions";

export const metadata = { title: "Departments | MPI ERP" };

export default async function DepartmentsPage() {
  await requirePermission(PERMISSIONS.DEPARTMENTS_MANAGE);

  const departments = await prisma.department.findMany({
    include: { _count: { select: { programmes: true, subjects: true, faculty: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton />
          <h1 className="mt-1 text-2xl font-semibold">Departments</h1>
          <p className="text-sm text-muted-foreground">
            Group programmes, subjects and faculty under departments.
          </p>
        </div>
        <CreateDepartmentDialog />
      </div>

      {departments.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No departments yet. Add one to start building the academic structure.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Programmes</TableHead>
              <TableHead>Subjects</TableHead>
              <TableHead>Faculty</TableHead>
              <TableHead>Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {departments.map((dept) => (
              <TableRow key={dept.id}>
                <TableCell className="font-mono text-xs">{dept.code}</TableCell>
                <TableCell className="font-medium">{dept.name}</TableCell>
                <TableCell className="text-muted-foreground">{dept._count.programmes}</TableCell>
                <TableCell className="text-muted-foreground">{dept._count.subjects}</TableCell>
                <TableCell className="text-muted-foreground">{dept._count.faculty}</TableCell>
                <TableCell>
                  <ActiveToggle
                    isActive={dept.isActive}
                    onToggle={toggleDepartmentActive.bind(null, dept.id)}
                    label={`Active status for ${dept.name}`}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
