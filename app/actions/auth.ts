"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/dal";
import { recordAuditLog } from "@/lib/logging/audit";

export async function logout() {
  const user = await getCurrentUser();
  const supabase = await createClient();
  await supabase.auth.signOut();

  if (user) {
    await recordAuditLog({
      userId: user.id,
      action: "LOGOUT",
      module: "auth",
      entityType: "UserProfile",
      entityId: user.id,
    });
  }

  redirect("/login");
}
