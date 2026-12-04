"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { InstitutionFormSchema } from "@/lib/validations/institution";

export type InstitutionFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function saveInstitutionProfile(
  _prevState: InstitutionFormState,
  formData: FormData,
): Promise<InstitutionFormState> {
  const user = await requirePermission(PERMISSIONS.INSTITUTION_MANAGE);

  const raw = {
    legalName: formData.get("legalName"),
    shortName: formData.get("shortName"),
    websiteUrl: formData.get("websiteUrl"),
    affiliation: formData.get("affiliation"),
    approvalBody: formData.get("approvalBody"),
    address: formData.get("address"),
    contactEmail: formData.get("contactEmail"),
    contactPhone: formData.get("contactPhone"),
    establishedYear: formData.get("establishedYear"),
  };

  const parsed = InstitutionFormSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;

  try {
    const existing = await prisma.institution.findFirst();

    const payload = {
      legalName: data.legalName,
      shortName: data.shortName,
      websiteUrl: data.websiteUrl || null,
      affiliation: data.affiliation || null,
      approvalBody: data.approvalBody || null,
      address: data.address || null,
      contactEmail: data.contactEmail || null,
      contactPhone: data.contactPhone || null,
      establishedYear: data.establishedYear ? Number(data.establishedYear) : null,
    };

    const institution = existing
      ? await prisma.institution.update({ where: { id: existing.id }, data: payload })
      : await prisma.institution.create({ data: payload });

    await recordAuditLog({
      userId: user.id,
      institutionId: institution.id,
      action: existing ? "INSTITUTION_UPDATE" : "INSTITUTION_CREATE",
      module: "academic",
      entityType: "Institution",
      entityId: institution.id,
      changeSummary: payload,
    });
  } catch {
    return { status: "error", fieldErrors: {}, formError: "Could not save. Try again." };
  }

  revalidatePath("/settings/institution");
  revalidatePath("/dashboard");
  return { status: "success" };
}
