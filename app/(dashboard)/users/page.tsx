import { requirePermission, getPermissionCodes } from "@/lib/auth/dal";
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
import { Badge } from "@/components/ui/badge";
import { CreateAdminDialog } from "@/components/academic/create-admin-dialog";
import { BackButton } from "@/components/navigation/back-button";

export const metadata = { title: "Administrators | MPI ERP" };

export default async function UsersPage() {
  const user = await requirePermission(PERMISSIONS.USERS_READ);
  const permissionCodes = getPermissionCodes(user);

  const [users, roles] = await Promise.all([
    prisma.userProfile.findMany({
      include: { roleAssignments: { include: { role: true, department: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton />
          <h1 className="mt-1 text-2xl font-semibold">Administrators</h1>
          <p className="text-sm text-muted-foreground">
            Every account is admin-created — there is no public sign-up (PLAN.md 26.1).
          </p>
        </div>
        {permissionCodes.has(PERMISSIONS.USERS_CREATE) ? (
          <CreateAdminDialog roles={roles.map((r) => ({ id: r.id, name: r.name }))} />
        ) : null}
      </div>

      {users.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No users yet. Run the seed script to create the three bootstrap administrators.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Roles</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.fullName}</TableCell>
                <TableCell className="text-muted-foreground">{row.email}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {row.roleAssignments.map((assignment) => (
                      <Badge key={assignment.id} variant="secondary">
                        {assignment.role.name}
                        {assignment.department ? ` · ${assignment.department.name}` : ""}
                      </Badge>
                    ))}
                    {row.roleAssignments.length === 0 ? (
                      <span className="text-xs text-muted-foreground">No role assigned</span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={row.status === "ACTIVE" ? "default" : "outline"}>
                    {row.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
