import * as z from "zod";

const percent = z.coerce.number().min(0).max(100);

export const AttainmentPolicyVersionFormSchema = z.object({
  versionLabel: z.string().trim().min(1, "Enter a version label, e.g. v1."),
  studentAchievementThresholdPercent: percent,
  level3MinPercent: percent,
  level2MinPercent: percent,
  level1MinPercent: percent,
  minimumParticipationPercent: percent,
  absentTreatment: z.enum(["EXCLUDE", "ZERO"]),
  exemptedTreatment: z.enum(["EXCLUDE", "ZERO"]),
  notAssessedTreatment: z.enum(["EXCLUDE", "ZERO"]),
  directWeightPercent: percent,
});
