import * as z from "zod";

export const ProgrammeFormSchema = z.object({
  code: z.string().trim().min(1, "Enter a programme code.").max(20),
  name: z.string().trim().min(2, "Enter a programme name."),
  programmeType: z.string().trim().min(1, "Enter a type, e.g. UG or PG."),
  departmentId: z.string().trim().optional().or(z.literal("")),
  award: z.string().trim().optional().or(z.literal("")),
  durationYears: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a whole number.")
    .optional()
    .or(z.literal("")),
  semesterCount: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a whole number.")
    .optional()
    .or(z.literal("")),
  regulations: z.string().trim().optional().or(z.literal("")),
});

export type ProgrammeFormValues = z.infer<typeof ProgrammeFormSchema>;
