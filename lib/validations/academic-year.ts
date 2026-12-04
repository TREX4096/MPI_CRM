import * as z from "zod";

export const SESSION_STATUS_VALUES = ["PLANNED", "ACTIVE", "COMPLETED", "ARCHIVED"] as const;

export const AcademicYearFormSchema = z
  .object({
    label: z.string().trim().min(2, "Enter a label, e.g. 2026-27."),
    startDate: z.string().min(1, "Choose a start date."),
    endDate: z.string().min(1, "Choose an end date."),
    status: z.enum(SESSION_STATUS_VALUES),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: "End date must be after the start date.",
    path: ["endDate"],
  });

export const AcademicSessionFormSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a session name, e.g. Odd Semester."),
    startDate: z.string().min(1, "Choose a start date."),
    endDate: z.string().min(1, "Choose an end date."),
    admissionYear: z
      .string()
      .trim()
      .regex(/^\d{4}$/, "Enter a 4-digit year.")
      .optional()
      .or(z.literal("")),
    status: z.enum(SESSION_STATUS_VALUES),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: "End date must be after the start date.",
    path: ["endDate"],
  });
