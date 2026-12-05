/**
 * Attainment policy configuration shape (PLAN.md 14.1). Stored as the
 * `config` Json column on AttainmentPolicyVersion -- the exact numbers are
 * institutional policy, not fixed by code, and must be versioned and
 * approved. See lib/attainment/policy-defaults.ts for the illustrative
 * starting values this ships with (PLAN.md 14.2/14.3/15.3 examples).
 */

export type AbsentLikeTreatment = "EXCLUDE" | "ZERO";

export type ParticipationStatus = "PRESENT" | "ABSENT" | "EXEMPTED" | "NOT_ASSESSED";

export interface AttainmentLevelBoundary {
  level: number;
  minPercent: number;
}

export interface AttainmentPolicyConfig {
  /** Minimum % of a CO's mapped marks a student must score to count as "meeting the target." */
  studentAchievementThresholdPercent: number;
  /** Sorted descending by minPercent; the first boundary the achievement % clears wins. */
  attainmentLevelBoundaries: AttainmentLevelBoundary[];
  absentTreatment: AbsentLikeTreatment;
  exemptedTreatment: AbsentLikeTreatment;
  notAssessedTreatment: AbsentLikeTreatment;
  /** Below this % of enrolled students actually assessed, the result carries a warning. */
  minimumParticipationPercent: number;
  roundingDecimalPlaces: number;
  /** Direct/indirect split for final attainment (PLAN.md 15.3). Must sum to 1. */
  directWeight: number;
  indirectWeight: number;
}

export interface StudentCoInput {
  studentId: string;
  /** Sum of marksObtained across the CO's mapped questions; null if nothing was ever recorded. */
  marksObtained: number | null;
  /** Sum of allocatedMarks across the CO's mapped questions -- the ceiling marksObtained is judged against. */
  maxMarks: number;
  participationStatus: ParticipationStatus;
}

export interface CoAchievementResult {
  totalStudents: number;
  eligibleAssessedCount: number;
  meetingTargetCount: number;
  achievementPercent: number;
  attainmentLevel: number;
  warnings: string[];
}

export interface OutcomeContribution {
  /** The CO's own achievementPercent from its CoAchievementResult. */
  outcomeAchievementPercent: number;
  /** CO-PO or CO-PSO mapping strength, 1-3 (0 is never passed in -- it means "no contribution"). */
  mappingStrength: number;
}

export interface WeightedOutcomeResult {
  value: number;
  contributingCount: number;
}

export interface FinalAttainmentResult {
  finalPercent: number;
  usedIndirect: boolean;
}

export interface IndirectRatingAnswer {
  /** The FeedbackOption.value the respondent picked. */
  optionValue: number;
  /** The highest value among that question's own options -- the scale to normalize against. */
  maxOptionValueForQuestion: number;
}

export interface IndirectAttainmentResult {
  /** null when there are no rating answers yet -- never fabricated as 0. */
  indirectPercent: number | null;
  answerCount: number;
}
