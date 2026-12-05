import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { BackButton } from "@/components/navigation/back-button";
import { getOwnStudent } from "@/lib/academic/student-scope";
import { submitFeedbackResponse } from "./actions";

export const metadata = { title: "Feedback | MPI ERP" };

export default async function StudentFeedbackFormPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const student = await getOwnStudent(user);
  if (!student) notFound();

  const { id } = await params;
  const form = await prisma.feedbackForm.findUnique({
    where: { id },
    include: { questions: { include: { options: { orderBy: { value: "asc" } } } } },
  });
  if (!form || form.programmeId !== student.programmeId) notFound();

  const existing = await prisma.feedbackResponse.findFirst({
    where: { formId: id, studentId: student.id },
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton fallbackHref="/student/feedback" />
        <h1 className="mt-1 text-2xl font-semibold">{form.title}</h1>
        {form.description ? (
          <p className="text-sm text-muted-foreground">{form.description}</p>
        ) : null}
      </div>

      {existing ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          You have already submitted this feedback form. Thank you.
        </p>
      ) : (
        <form action={submitFeedbackResponse.bind(null, id)} className="flex flex-col gap-6">
          {form.questions.map((question) => (
            <div key={question.id} className="flex flex-col gap-2">
              <Label>{question.text}</Label>
              {question.type === "rating" ? (
                <RadioGroup name={`q_${question.id}`} className="flex flex-wrap gap-4">
                  {question.options.map((option) => (
                    <label key={option.id} className="flex items-center gap-2 text-sm">
                      <RadioGroupItem value={option.id} />
                      {option.label}
                    </label>
                  ))}
                </RadioGroup>
              ) : (
                <Textarea name={`q_${question.id}`} rows={3} />
              )}
            </div>
          ))}

          {form.questions.length === 0 ? (
            <p className="text-sm text-muted-foreground">This form has no questions yet.</p>
          ) : (
            <Button type="submit" className="self-start">
              Submit feedback
            </Button>
          )}
        </form>
      )}
    </div>
  );
}
