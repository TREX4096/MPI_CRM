import * as z from "zod";

export const SemesterFormSchema = z.object({
  sessionId: z.string().trim().min(1, "Choose a session."),
  number: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a whole number.")
    .min(1, "Enter the semester number."),
  name: z.string().trim().optional().or(z.literal("")),
});

export const ClassSectionFormSchema = z.object({
  name: z.string().trim().min(1, "Enter a section name, e.g. A."),
});
