import * as z from "zod";

export const CreateAdminFormSchema = z.object({
  fullName: z.string().trim().min(2, "Enter a full name."),
  email: z.email("Enter a valid email."),
  roleId: z.string().trim().min(1, "Choose a role."),
});

export type CreateAdminFormValues = z.infer<typeof CreateAdminFormSchema>;
