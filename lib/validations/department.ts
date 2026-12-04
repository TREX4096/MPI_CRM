import * as z from "zod";

export const DepartmentFormSchema = z.object({
  code: z.string().trim().min(1, "Enter a department code.").max(20),
  name: z.string().trim().min(2, "Enter a department name."),
});

export type DepartmentFormValues = z.infer<typeof DepartmentFormSchema>;
