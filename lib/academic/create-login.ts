import "server-only";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma/client";
import { createAdminClient } from "@/lib/supabase/admin";

export type CreateLoginResult =
  | { ok: true; email: string; temporaryPassword: string }
  | { ok: false; error: string };

function generateTemporaryPassword() {
  return crypto.randomBytes(16).toString("base64url");
}

/**
 * Shared by Faculty and Student "Create login" actions: creates a
 * Supabase Auth user + UserProfile + role assignment, then runs the
 * caller's `link` callback to attach that new profile id to the existing
 * Faculty/Student row. Rolls back the auth user if anything after it
 * fails, so we never leave an orphaned Supabase account (same pattern as
 * the Administrators page's createAdminUser).
 */
export async function createLinkedLogin(params: {
  email: string;
  fullName: string;
  roleId: string;
  link: (profileId: string) => Promise<unknown>;
}): Promise<CreateLoginResult> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY is not configured yet. Add it before creating logins.",
    };
  }

  const existingProfile = await prisma.userProfile.findUnique({ where: { email: params.email } });
  if (existingProfile) {
    return { ok: false, error: "A user with that email already exists." };
  }

  const temporaryPassword = generateTemporaryPassword();
  const admin = createAdminClient();

  const { data, error } = await admin.auth.admin.createUser({
    email: params.email,
    password: temporaryPassword,
    email_confirm: true,
  });
  if (error || !data.user) {
    return { ok: false, error: error?.message ?? "Could not create the account." };
  }

  try {
    const profile = await prisma.userProfile.create({
      data: {
        supabaseUserId: data.user.id,
        email: params.email,
        fullName: params.fullName,
        roleAssignments: { create: { roleId: params.roleId } },
      },
    });
    await params.link(profile.id);
  } catch (dbError) {
    await admin.auth.admin.deleteUser(data.user.id);
    return {
      ok: false,
      error:
        dbError instanceof Error && dbError.message.includes("Unique constraint")
          ? "That record already has a login, or the email is already in use."
          : "Could not save the login. The auth account was rolled back.",
    };
  }

  return { ok: true, email: params.email, temporaryPassword };
}
