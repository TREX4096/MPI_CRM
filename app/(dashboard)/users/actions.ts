"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { CreateAdminFormSchema } from "@/lib/validations/user";

export type CreateAdminState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success"; email: string; temporaryPassword: string };

function generateTemporaryPassword() {
  // 16 random bytes -> 22-char base64url string, well above Supabase's
  // minimum and never persisted anywhere after this response.
  return crypto.randomBytes(16).toString("base64url");
}

export async function createAdminUser(
  _prevState: CreateAdminState,
  formData: FormData,
): Promise<CreateAdminState> {
  const actor = await requirePermission(PERMISSIONS.USERS_CREATE);

  const parsed = CreateAdminFormSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    roleId: formData.get("roleId"),
  });

  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { fullName, email, roleId } = parsed.data;

  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) {
    return { status: "error", fieldErrors: {}, formError: "Selected role no longer exists." };
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        "SUPABASE_SERVICE_ROLE_KEY is not configured yet. Add it to .env.local before creating accounts.",
    };
  }

  const temporaryPassword = generateTemporaryPassword();
  const admin = createAdminClient();

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password: temporaryPassword,
    email_confirm: true,
  });

  if (createError || !created.user) {
    return {
      status: "error",
      fieldErrors: {},
      formError: createError?.message ?? "Could not create the account.",
    };
  }

  try {
    const profile = await prisma.userProfile.create({
      data: {
        supabaseUserId: created.user.id,
        email,
        fullName,
        roleAssignments: { create: { roleId: role.id } },
      },
    });

    await recordAuditLog({
      userId: actor.id,
      action: "USER_CREATE",
      module: "users",
      entityType: "UserProfile",
      entityId: profile.id,
      changeSummary: { email, roleCode: role.code },
    });
  } catch (dbError) {
    // Roll back the auth user so we don't leave an orphaned Supabase account.
    await admin.auth.admin.deleteUser(created.user.id);
    return {
      status: "error",
      fieldErrors: {},
      formError:
        dbError instanceof Error && dbError.message.includes("Unique constraint")
          ? "A user with that email already exists."
          : "Could not save the user profile. The auth account was rolled back.",
    };
  }

  revalidatePath("/users");
  return { status: "success", email, temporaryPassword };
}
