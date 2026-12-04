import * as z from "zod";

export const StudentFormSchema = z.object({
  programmeId: z.string().trim().min(1, "Choose a programme."),
  admissionNumber: z.string().trim().min(1, "Enter an admission number."),
  rollNumber: z.string().trim().optional().or(z.literal("")),
  admissionYear: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter a 4-digit year.")
    .optional()
    .or(z.literal("")),
  fullName: z.string().trim().min(2, "Enter the student's name."),
  email: z.email("Enter a valid email.").optional().or(z.literal("")),
  phone: z.string().trim().optional().or(z.literal("")),
});
