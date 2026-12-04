"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";

export type LoginState = { error?: string } | undefined;

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/dashboard");

  if (!email || !password) {
    return { error: "Enter both email and password." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    return { error: "Invalid email or password." };
  }

  const profile = await prisma.userProfile.findUnique({
    where: { supabaseUserId: data.user.id },
  });

  if (!profile || profile.status !== "ACTIVE") {
    await supabase.auth.signOut();
    return { error: "This account is not active. Contact an administrator." };
  }

  await recordAuditLog({
    userId: profile.id,
    action: "LOGIN_SUCCESS",
    module: "auth",
    entityType: "UserProfile",
    entityId: profile.id,
  });

  redirect(next.startsWith("/") ? next : "/dashboard");
}
