"use server";

import { createClient } from "@/lib/supabase/server";
import { ForgotPasswordSchema } from "@/lib/validations/auth";

export type ForgotPasswordState =
  | { status: "idle" }
  | { status: "error"; error: string }
  | { status: "success" };

export async function requestPasswordReset(
  _prevState: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const parsed = ForgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { status: "error", error: "Enter a valid email." };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const supabase = await createClient();

  // Supabase only sends an email if the address has an auth account, but we
  // return the same "success" response either way so this can't be used to
  // enumerate which emails are registered.
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl}/auth/confirm?next=/reset-password`,
  });

  return { status: "success" };
}
