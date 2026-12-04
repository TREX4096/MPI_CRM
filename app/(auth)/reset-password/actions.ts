"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/lib/logging/audit";
import { prisma } from "@/lib/prisma/client";
import { ResetPasswordSchema } from "@/lib/validations/auth";

export type ResetPasswordState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string };

export async function resetPassword(
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const parsed = ResetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      status: "error",
      fieldErrors: {},
      formError: "This reset link is invalid or has expired. Request a new one.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { status: "error", fieldErrors: {}, formError: error.message };
  }

  const profile = await prisma.userProfile.findUnique({ where: { supabaseUserId: user.id } });
  if (profile) {
    await recordAuditLog({
      userId: profile.id,
      action: "PASSWORD_RESET",
      module: "auth",
      entityType: "UserProfile",
      entityId: profile.id,
    });
  }

  redirect("/dashboard");
}
