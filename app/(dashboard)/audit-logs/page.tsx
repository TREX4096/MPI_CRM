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

export const metadata = { title: "Audit Log | MPI ERP" };

const PAGE_SIZE = 50;

export default async function AuditLogsPage() {
  await requirePermission(PERMISSIONS.AUDIT_READ);

  const logs = await prisma.auditLog.findMany({
    include: { user: { select: { fullName: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: PAGE_SIZE,
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton />
        <h1 className="mt-1 text-2xl font-semibold">Audit Log</h1>
        <p className="text-sm text-muted-foreground">
          Append-only system activity. Showing the most recent {PAGE_SIZE} events.
        </p>
      </div>

      {logs.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No activity recorded yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Module</TableHead>
              <TableHead>Entity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {log.createdAt.toLocaleString()}
                </TableCell>
                <TableCell>{log.user?.fullName ?? "System"}</TableCell>
                <TableCell className="font-mono text-xs">{log.action}</TableCell>
                <TableCell>{log.module}</TableCell>
                <TableCell className="text-muted-foreground">
                  {log.entityType ? `${log.entityType}${log.entityId ? ` #${log.entityId.slice(0, 8)}` : ""}` : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
