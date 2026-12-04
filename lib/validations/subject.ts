import * as z from "zod";

export const SubjectTypeFormSchema = z.object({
  code: z.string().trim().min(1, "Enter a code.").max(30),
  name: z.string().trim().min(2, "Enter a name."),
});

const optionalInt = z
  .string()
  .trim()
  .regex(/^\d+$/, "Enter a whole number.")
  .optional()
  .or(z.literal(""));

export const SubjectFormSchema = z.object({
  programmeId: z.string().trim().min(1, "Choose a programme."),
  semesterId: z.string().trim().optional().or(z.literal("")),
  departmentId: z.string().trim().optional().or(z.literal("")),
  subjectTypeId: z.string().trim().optional().or(z.literal("")),
  code: z.string().trim().min(1, "Enter a subject code.").max(20),
  name: z.string().trim().min(2, "Enter a subject name."),
  credits: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter a number, e.g. 4 or 3.5.")
    .optional()
    .or(z.literal("")),
  lectureHours: optionalInt,
  tutorialHours: optionalInt,
  practicalHours: optionalInt,
});
