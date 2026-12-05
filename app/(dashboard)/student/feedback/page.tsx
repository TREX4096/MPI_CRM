import Link from "next/link";
import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { Badge } from "@/components/ui/badge";
import { getOwnStudent } from "@/lib/academic/student-scope";

export const metadata = { title: "Feedback | MPI ERP" };

export default async function StudentFeedbackPage() {
  const user = await requireUser();
  const student = await getOwnStudent(user);

  if (!student) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Feedback</h1>
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No student record is linked to your account yet.
        </p>
      </div>
    );
  }

  const now = new Date();
  const forms = await prisma.feedbackForm.findMany({
    where: {
      programmeId: student.programmeId,
      OR: [{ opensAt: null }, { opensAt: { lte: now } }],
      AND: [{ OR: [{ closesAt: null }, { closesAt: { gte: now } }] }],
    },
    include: { responses: { where: { studentId: student.id }, select: { id: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Feedback</h1>
        <p className="text-sm text-muted-foreground">
          Your responses help the institute track and improve programme outcomes.
        </p>
      </div>

      {forms.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No feedback forms open right now.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {forms.map((form) => {
            const alreadySubmitted = form.responses.length > 0;
            return (
              <li key={form.id}>
                <Link
                  href={`/student/feedback/${form.id}`}
                  className="flex items-center justify-between gap-4 rounded-md border p-3 hover:bg-accent hover:text-accent-foreground"
                >
                  <div>
                    <p className="text-sm font-medium">{form.title}</p>
                    {form.description ? (
                      <p className="text-xs text-muted-foreground">{form.description}</p>
                    ) : null}
                  </div>
                  <Badge variant={alreadySubmitted ? "secondary" : "default"}>
                    {alreadySubmitted ? "Submitted" : "Open"}
                  </Badge>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
