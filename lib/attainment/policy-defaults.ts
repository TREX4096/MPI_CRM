import type { AttainmentPolicyConfig } from "./types";

/**
 * Illustrative defaults lifted directly from PLAN.md sections 14.2, 14.3
 * and 15.3 -- the plan is explicit that these are examples, not MPI's
 * approved policy ("These are examples, not MPI-approved rules"). Used to
 * pre-fill a new AttainmentPolicyVersion so OBE Admin has a sensible
 * starting point to review and change, never as silently-assumed truth.
 * Every screen that shows a calculation result must display which policy
 * version produced it (PLAN.md 15.3: "show the formula and weights used").
 */
export const ILLUSTRATIVE_DEFAULT_POLICY: AttainmentPolicyConfig = {
  studentAchievementThresholdPercent: 60,
  attainmentLevelBoundaries: [
    { level: 3, minPercent: 70 },
    { level: 2, minPercent: 60 },
    { level: 1, minPercent: 50 },
    { level: 0, minPercent: 0 },
  ],
  absentTreatment: "EXCLUDE",
  exemptedTreatment: "EXCLUDE",
  notAssessedTreatment: "EXCLUDE",
  minimumParticipationPercent: 70,
  roundingDecimalPlaces: 2,
  directWeight: 0.8,
  indirectWeight: 0.2,
};

export const ATTAINMENT_FORMULA_VERSION = "illustrative-v1-plan-14-15";
