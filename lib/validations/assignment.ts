import * as z from "zod";

export const CreateAssignmentFormSchema = z.object({
  assessmentId: z.string().trim().min(1),
  title: z.string().trim().min(3, "Enter a title."),
  description: z.string().trim().optional().or(z.literal("")),
  dueDate: z.string().trim().optional().or(z.literal("")),
});

export const GradeAssignmentSubmissionSchema = z.object({
  marksObtained: z.coerce.number().min(0).optional(),
  feedback: z.string().trim().optional().or(z.literal("")),
});
