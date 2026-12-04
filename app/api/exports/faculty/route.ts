import { requirePermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { prisma } from "@/lib/prisma/client";
import { buildCsv, csvResponse } from "@/lib/csv/build-csv";
import { recordAuditLog } from "@/lib/logging/audit";

export async function GET() {
  const user = await requirePermission(PERMISSIONS.FACULTY_MANAGE);

  const faculty = await prisma.faculty.findMany({
    include: { department: true },
    orderBy: { fullName: "asc" },
  });

  const csv = buildCsv(
    ["Full Name", "Employee Code", "Designation", "Department", "Email", "Phone", "Active"],
    faculty.map((f) => [
      f.fullName,
      f.employeeCode,
      f.designation,
      f.department?.name,
      f.email,
      f.phone,
      f.isActive ? "Yes" : "No",
    ]),
  );

  await recordAuditLog({
    userId: user.id,
    action: "EXPORT_FACULTY_CSV",
    module: "reports",
    entityType: "Faculty",
    changeSummary: { count: faculty.length },
  });

  return csvResponse(csv, "faculty.csv");
}
