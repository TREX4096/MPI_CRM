import * as z from "zod";

export const CreateLessonPlanSchema = z.object({
  title: z.string().trim().min(3, "Enter a title."),
  content: z.string().trim().optional().or(z.literal("")),
});
