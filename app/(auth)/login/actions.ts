"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";

export type LoginState = { error?: string } | undefined;

const RATE_LIMIT_WINDOW_MINUTES = 15;
const RATE_LIMIT_MAX_ATTEMPTS = 5;

/**
 * DB-backed (not in-memory) so it works correctly across Vercel's multiple
 * serverless instances -- an in-memory counter would reset per instance and
 * give no real protection. Reuses AuditLog (already the append-only event
 * store, PLAN.md 24) rather than a new table just for this.
 */
async function isRateLimited(email: string): Promise<boolean> {
  const cutoff = new Date(Date.now() - RATE_LIMIT_WINDOW_MINUTES * 60 * 1000);
  const recentFailures = await prisma.auditLog.findMany({
    where: { action: "LOGIN_FAILED", createdAt: { gte: cutoff } },
    select: { changeSummary: true },
  });
  const matchingCount = recentFailures.filter(
    (log) => (log.changeSummary as { email?: string } | null)?.email === email,
  ).length;
  return matchingCount >= RATE_LIMIT_MAX_ATTEMPTS;
}

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/dashboard");

  if (!email || !password) {
    return { error: "Enter both email and password." };
  }

  if (await isRateLimited(email)) {
    return {
      error: `Too many failed attempts. Try again in ${RATE_LIMIT_WINDOW_MINUTES} minutes.`,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    await recordAuditLog({
      action: "LOGIN_FAILED",
      module: "auth",
      changeSummary: { email },
    });
    return { error: "Invalid email or password." };
  }

  const profile = await prisma.userProfile.findUnique({
    where: { supabaseUserId: data.user.id },
  });

  if (!profile || profile.status !== "ACTIVE") {
    await supabase.auth.signOut();
    await recordAuditLog({
      action: "LOGIN_FAILED",
      module: "auth",
      changeSummary: { email, reason: "inactive_account" },
    });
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
