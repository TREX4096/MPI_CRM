import { requirePermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { prisma } from "@/lib/prisma/client";
import { buildCsv, csvResponse } from "@/lib/csv/build-csv";
import { recordAuditLog } from "@/lib/logging/audit";

export async function GET() {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const subjects = await prisma.subject.findMany({
    include: { programme: true, semester: true, subjectType: true },
    orderBy: [{ programme: { name: "asc" } }, { code: "asc" }],
  });

  const csv = buildCsv(
    ["Code", "Name", "Programme", "Semester", "Type", "Credits", "Lecture Hrs", "Tutorial Hrs", "Practical Hrs", "Active"],
    subjects.map((s) => [
      s.code,
      s.name,
      s.programme.name,
      s.semester ? (s.semester.name ?? `Semester ${s.semester.number}`) : null,
      s.subjectType?.name,
      s.credits?.toString(),
      s.lectureHours,
      s.tutorialHours,
      s.practicalHours,
      s.isActive ? "Yes" : "No",
    ]),
  );

  await recordAuditLog({
    userId: user.id,
    action: "EXPORT_SUBJECTS_CSV",
    module: "reports",
    entityType: "Subject",
    changeSummary: { count: subjects.length },
  });

  return csvResponse(csv, "subjects.csv");
}
