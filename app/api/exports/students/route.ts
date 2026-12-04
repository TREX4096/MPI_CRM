import { requirePermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { prisma } from "@/lib/prisma/client";
import { buildCsv, csvResponse } from "@/lib/csv/build-csv";
import { recordAuditLog } from "@/lib/logging/audit";

export async function GET() {
  const user = await requirePermission(PERMISSIONS.STUDENTS_MANAGE);

  const students = await prisma.student.findMany({
    include: { programme: true },
    orderBy: { fullName: "asc" },
  });

  const csv = buildCsv(
    ["Full Name", "Admission Number", "Roll Number", "Programme", "Admission Year", "Email", "Phone", "Active"],
    students.map((s) => [
      s.fullName,
      s.admissionNumber,
      s.rollNumber,
      s.programme.name,
      s.admissionYear,
      s.email,
      s.phone,
      s.isActive ? "Yes" : "No",
    ]),
  );

  await recordAuditLog({
    userId: user.id,
    action: "EXPORT_STUDENTS_CSV",
    module: "reports",
    entityType: "Student",
    changeSummary: { count: students.length },
  });

  return csvResponse(csv, "students.csv");
}
