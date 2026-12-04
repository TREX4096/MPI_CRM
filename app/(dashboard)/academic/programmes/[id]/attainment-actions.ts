"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { AttainmentPolicyVersionFormSchema } from "@/lib/validations/attainment-policy";
import { ILLUSTRATIVE_DEFAULT_POLICY } from "@/lib/attainment/policy-defaults";
import type { AttainmentPolicyConfig } from "@/lib/attainment/types";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

async function getOrCreatePolicy(programmeId: string) {
  const existing = await prisma.attainmentPolicy.findFirst({ where: { programmeId } });
  if (existing) return existing;
  return prisma.attainmentPolicy.create({
    data: { programmeId, name: "Default Attainment Policy" },
  });
}

export async function createAttainmentPolicyVersion(
  programmeId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_ATTAINMENT_CALCULATE);

  const parsed = AttainmentPolicyVersionFormSchema.safeParse({
    versionLabel: formData.get("versionLabel"),
    studentAchievementThresholdPercent: formData.get("studentAchievementThresholdPercent"),
    level3MinPercent: formData.get("level3MinPercent"),
    level2MinPercent: formData.get("level2MinPercent"),
    level1MinPercent: formData.get("level1MinPercent"),
    minimumParticipationPercent: formData.get("minimumParticipationPercent"),
    absentTreatment: formData.get("absentTreatment"),
    exemptedTreatment: formData.get("exemptedTreatment"),
    notAssessedTreatment: formData.get("notAssessedTreatment"),
    directWeightPercent: formData.get("directWeightPercent"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const d = parsed.data;
  const config: AttainmentPolicyConfig = {
    studentAchievementThresholdPercent: d.studentAchievementThresholdPercent,
    attainmentLevelBoundaries: [
      { level: 3, minPercent: d.level3MinPercent },
      { level: 2, minPercent: d.level2MinPercent },
      { level: 1, minPercent: d.level1MinPercent },
      { level: 0, minPercent: 0 },
    ],
    absentTreatment: d.absentTreatment,
    exemptedTreatment: d.exemptedTreatment,
    notAssessedTreatment: d.notAssessedTreatment,
    minimumParticipationPercent: d.minimumParticipationPercent,
    roundingDecimalPlaces: ILLUSTRATIVE_DEFAULT_POLICY.roundingDecimalPlaces,
    directWeight: d.directWeightPercent / 100,
    indirectWeight: 1 - d.directWeightPercent / 100,
  };

  const policy = await getOrCreatePolicy(programmeId);

  let version;
  try {
    version = await prisma.attainmentPolicyVersion.create({
      data: {
        attainmentPolicyId: policy.id,
        versionLabel: d.versionLabel,
        config: config as object,
      },
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A policy version with that label already exists."
          : "Could not create the policy version.",
    };
  }

  await recordAuditLog({
    userId: user.id,
    action: "ATTAINMENT_POLICY_VERSION_CREATE",
    module: "attainment",
    entityType: "AttainmentPolicyVersion",
    entityId: version.id,
  });

  revalidatePath(`/academic/programmes/${programmeId}`);
  return { status: "success" };
}

export async function approveAttainmentPolicyVersion(programmeId: string, versionId: string) {
  const user = await requirePermission(PERMISSIONS.OBE_ATTAINMENT_APPROVE);

  const version = await prisma.attainmentPolicyVersion.update({
    where: { id: versionId },
    data: { status: "APPROVED", approvedByUserId: user.id, approvedAt: new Date() },
  });

  await recordAuditLog({
    userId: user.id,
    action: "ATTAINMENT_POLICY_VERSION_APPROVE",
    module: "attainment",
    entityType: "AttainmentPolicyVersion",
    entityId: version.id,
  });

  revalidatePath(`/academic/programmes/${programmeId}`);
}
