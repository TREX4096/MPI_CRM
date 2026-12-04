import * as z from "zod";

export const FacultyFormSchema = z.object({
  employeeCode: z.string().trim().min(1, "Enter an employee code."),
  designation: z.string().trim().optional().or(z.literal("")),
  departmentId: z.string().trim().optional().or(z.literal("")),
  fullName: z.string().trim().min(2, "Enter the faculty member's name."),
  email: z.email("Enter a valid email.").optional().or(z.literal("")),
  phone: z.string().trim().optional().or(z.literal("")),
});
