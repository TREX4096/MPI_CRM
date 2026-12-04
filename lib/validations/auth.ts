import * as z from "zod";

export const ForgotPasswordSchema = z.object({
  email: z.email("Enter a valid email."),
});

export const ResetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Be at least 8 characters long.")
      .regex(/[a-zA-Z]/, "Contain at least one letter.")
      .regex(/[0-9]/, "Contain at least one number."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
