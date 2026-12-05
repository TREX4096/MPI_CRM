import type {
  AttainmentPolicyConfig,
  CoAchievementResult,
  FinalAttainmentResult,
  IndirectAttainmentResult,
  IndirectRatingAnswer,
  OutcomeContribution,
  StudentCoInput,
  WeightedOutcomeResult,
} from "./types";

/**
 * Attainment calculation engine (PLAN.md section 14). Pure functions only
 * -- no database access, no UI concerns -- so they can be unit-tested
 * against hand-calculated examples (see engine.test.ts) and called
 * identically from any server action. PLAN.md 14: "The calculation engine
 * must be a reusable, server-side module with unit tests. Do not place
 * calculation logic directly inside UI components."
 *
 * Deliberately no `import "server-only"` here, unlike most of lib/: that
 * package always throws outside Next's own bundler (it has no real guard
 * logic, just an unconditional throw that only Next's webpack/turbopack
 * config knows to intercept), which would make this module untestable
 * under Vitest. It holds no secrets and touches no I/O, so it doesn't need
 * the guard -- callers that do (the server actions invoking it) already
 * have their own.
 */

function round(value: number, decimalPlaces: number): number {
  const factor = 10 ** decimalPlaces;
  return Math.round(value * factor) / factor;
}

/**
 * CO Achievement % = (eligible students meeting the target / eligible
 * assessed students) x 100 -- PLAN.md 14.2's formula, verbatim.
 */
export function calculateCoAchievement(
  students: StudentCoInput[],
  policy: AttainmentPolicyConfig,
): CoAchievementResult {
  const warnings: string[] = [];
  let eligibleAssessedCount = 0;
  let meetingTargetCount = 0;

  for (const student of students) {
    const treatment =
      student.participationStatus === "ABSENT"
        ? policy.absentTreatment
        : student.participationStatus === "EXEMPTED"
          ? policy.exemptedTreatment
          : student.participationStatus === "NOT_ASSESSED" || student.marksObtained === null
            ? policy.notAssessedTreatment
            : null; // PRESENT with real marks: always included

    if (treatment === "EXCLUDE") continue;

    const marks = treatment === "ZERO" ? 0 : (student.marksObtained ?? 0);
    eligibleAssessedCount += 1;

    const percent = student.maxMarks > 0 ? (marks / student.maxMarks) * 100 : 0;
    if (percent >= policy.studentAchievementThresholdPercent) {
      meetingTargetCount += 1;
    }
  }

  const achievementPercent =
    eligibleAssessedCount > 0
      ? round((meetingTargetCount / eligibleAssessedCount) * 100, policy.roundingDecimalPlaces)
      : 0;

  if (eligibleAssessedCount === 0) {
    warnings.push("No eligible assessed students -- achievement forced to 0%.");
  } else {
    const participationPercent = (eligibleAssessedCount / students.length) * 100;
    if (students.length > 0 && participationPercent < policy.minimumParticipationPercent) {
      warnings.push(
        `Only ${round(participationPercent, 1)}% of enrolled students were eligible/assessed, below the policy's minimum of ${policy.minimumParticipationPercent}%.`,
      );
    }
  }

  const sortedBoundaries = [...policy.attainmentLevelBoundaries].sort(
    (a, b) => b.minPercent - a.minPercent,
  );
  const attainmentLevel =
    sortedBoundaries.find((b) => achievementPercent >= b.minPercent)?.level ??
    sortedBoundaries[sortedBoundaries.length - 1]?.level ??
    0;

  return {
    totalStudents: students.length,
    eligibleAssessedCount,
    meetingTargetCount,
    achievementPercent,
    attainmentLevel,
    warnings,
  };
}

/**
 * PO_j = SUM(CO_i x M_ij) / SUM(M_ij) -- PLAN.md 15.1, verbatim. Used
 * identically for PSO (CO-PSO mapping). Only non-zero mappings should be
 * passed in; a mapping strength of 0 means "no contribution" and must be
 * filtered out by the caller before this runs.
 */
export function calculateWeightedOutcomeAttainment(
  contributions: OutcomeContribution[],
  roundingDecimalPlaces: number,
): WeightedOutcomeResult {
  const totalWeight = contributions.reduce((sum, c) => sum + c.mappingStrength, 0);
  if (totalWeight === 0) {
    return { value: 0, contributingCount: 0 };
  }
  const weightedSum = contributions.reduce(
    (sum, c) => sum + c.outcomeAchievementPercent * c.mappingStrength,
    0,
  );
  return {
    value: round(weightedSum / totalWeight, roundingDecimalPlaces),
    contributingCount: contributions.length,
  };
}

/**
 * Final PO/PSO = directWeight x Direct + indirectWeight x Indirect
 * (PLAN.md 15.3). When no indirect value exists yet (no feedback survey
 * mapped to this outcome), the final value is the direct value alone --
 * never a fabricated indirect number.
 */
export function calculateFinalAttainment(
  directPercent: number,
  indirectPercent: number | null,
  policy: AttainmentPolicyConfig,
): FinalAttainmentResult {
  if (indirectPercent === null) {
    return { finalPercent: directPercent, usedIndirect: false };
  }
  return {
    finalPercent: round(
      policy.directWeight * directPercent + policy.indirectWeight * indirectPercent,
      policy.roundingDecimalPlaces,
    ),
    usedIndirect: true,
  };
}

/**
 * Indirect attainment from a feedback survey's rating-type answers (PLAN.md
 * section 16 / the new document's section 19). Each answer is normalized
 * against its own question's rating scale (e.g. a 1-5 scale becomes a
 * percent of 5) before averaging, so questions on different scales within
 * the same form don't need a shared scale. Text-type answers carry no
 * `optionValue` and are never passed in here -- they're qualitative
 * evidence, not something to average into a number.
 */
export function calculateIndirectAttainment(
  answers: IndirectRatingAnswer[],
  roundingDecimalPlaces: number,
): IndirectAttainmentResult {
  if (answers.length === 0) {
    return { indirectPercent: null, answerCount: 0 };
  }
  const percents = answers.map((a) =>
    a.maxOptionValueForQuestion > 0 ? (a.optionValue / a.maxOptionValueForQuestion) * 100 : 0,
  );
  const average = percents.reduce((sum, p) => sum + p, 0) / percents.length;
  return { indirectPercent: round(average, roundingDecimalPlaces), answerCount: answers.length };
}
