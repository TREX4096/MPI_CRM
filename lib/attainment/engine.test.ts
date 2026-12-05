import { describe, it, expect } from "vitest";
import {
  calculateCoAchievement,
  calculateWeightedOutcomeAttainment,
  calculateFinalAttainment,
  calculateIndirectAttainment,
} from "./engine";
import { ILLUSTRATIVE_DEFAULT_POLICY } from "./policy-defaults";

// Hand-calculated examples matching PLAN.md 14.2/15.1/15.3 so the engine's
// behavior is independently verifiable, not just "trust the code."

describe("calculateCoAchievement", () => {
  it("matches a hand-calculated example at the PLAN.md illustrative thresholds", () => {
    // 10 students, threshold 60% of 20 marks (= 12 marks).
    // 7 score >= 12 (meeting target), 3 score below it.
    // Expected achievement = 7/10 = 70% -> Level 3 (>= 70% boundary).
    const students = [
      ...Array.from({ length: 7 }, (_, i) => ({
        studentId: `meets-${i}`,
        marksObtained: 15,
        maxMarks: 20,
        participationStatus: "PRESENT" as const,
      })),
      ...Array.from({ length: 3 }, (_, i) => ({
        studentId: `misses-${i}`,
        marksObtained: 8,
        maxMarks: 20,
        participationStatus: "PRESENT" as const,
      })),
    ];

    const result = calculateCoAchievement(students, ILLUSTRATIVE_DEFAULT_POLICY);

    expect(result.eligibleAssessedCount).toBe(10);
    expect(result.meetingTargetCount).toBe(7);
    expect(result.achievementPercent).toBe(70);
    expect(result.attainmentLevel).toBe(3);
    expect(result.warnings).toHaveLength(0);
  });

  it("excludes absent students by default, per the illustrative policy", () => {
    const students = [
      { studentId: "a", marksObtained: 18, maxMarks: 20, participationStatus: "PRESENT" as const },
      { studentId: "b", marksObtained: null, maxMarks: 20, participationStatus: "ABSENT" as const },
    ];

    const result = calculateCoAchievement(students, ILLUSTRATIVE_DEFAULT_POLICY);

    // Only the present student is eligible; they meet the 60% target (18/20 = 90%).
    expect(result.eligibleAssessedCount).toBe(1);
    expect(result.meetingTargetCount).toBe(1);
    expect(result.achievementPercent).toBe(100);
    // 2 enrolled, 1 eligible -> 50% participation, below the 70% minimum -> warning.
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("returns 0% and a warning when no student is eligible", () => {
    const students = [
      { studentId: "a", marksObtained: null, maxMarks: 20, participationStatus: "ABSENT" as const },
    ];

    const result = calculateCoAchievement(students, ILLUSTRATIVE_DEFAULT_POLICY);

    expect(result.eligibleAssessedCount).toBe(0);
    expect(result.achievementPercent).toBe(0);
    expect(result.attainmentLevel).toBe(0);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("counts a ZERO-treated absence toward the denominator with 0 marks", () => {
    const policy = { ...ILLUSTRATIVE_DEFAULT_POLICY, absentTreatment: "ZERO" as const };
    const students = [
      { studentId: "a", marksObtained: 18, maxMarks: 20, participationStatus: "PRESENT" as const },
      { studentId: "b", marksObtained: null, maxMarks: 20, participationStatus: "ABSENT" as const },
    ];

    const result = calculateCoAchievement(students, policy);

    expect(result.eligibleAssessedCount).toBe(2);
    expect(result.meetingTargetCount).toBe(1); // only the present student clears 60%
    expect(result.achievementPercent).toBe(50);
  });
});

describe("calculateWeightedOutcomeAttainment", () => {
  it("matches PLAN.md 15.1's PO_j = SUM(CO_i x M_ij) / SUM(M_ij)", () => {
    // CO1 (70%) maps at strength 3, CO2 (50%) maps at strength 1.
    // Expected = (70*3 + 50*1) / (3+1) = (210+50)/4 = 65.
    const result = calculateWeightedOutcomeAttainment(
      [
        { outcomeAchievementPercent: 70, mappingStrength: 3 },
        { outcomeAchievementPercent: 50, mappingStrength: 1 },
      ],
      2,
    );

    expect(result.value).toBe(65);
    expect(result.contributingCount).toBe(2);
  });

  it("returns 0 when there are no contributing mappings", () => {
    const result = calculateWeightedOutcomeAttainment([], 2);
    expect(result.value).toBe(0);
    expect(result.contributingCount).toBe(0);
  });
});

describe("calculateFinalAttainment", () => {
  it("matches PLAN.md 15.3's illustrative 80/20 direct/indirect split", () => {
    // Final = 0.8*75 + 0.2*60 = 60 + 12 = 72.
    const result = calculateFinalAttainment(75, 60, ILLUSTRATIVE_DEFAULT_POLICY);
    expect(result.finalPercent).toBe(72);
    expect(result.usedIndirect).toBe(true);
  });

  it("falls back to the direct value alone when no indirect data exists", () => {
    const result = calculateFinalAttainment(75, null, ILLUSTRATIVE_DEFAULT_POLICY);
    expect(result.finalPercent).toBe(75);
    expect(result.usedIndirect).toBe(false);
  });
});

describe("calculateIndirectAttainment", () => {
  it("normalizes each answer against its own question's scale before averaging", () => {
    // Q1 on a 1-5 scale, answer 4 -> 80%. Q2 on a 1-10 scale, answer 6 -> 60%.
    // Average = (80 + 60) / 2 = 70.
    const result = calculateIndirectAttainment(
      [
        { optionValue: 4, maxOptionValueForQuestion: 5 },
        { optionValue: 6, maxOptionValueForQuestion: 10 },
      ],
      2,
    );
    expect(result.indirectPercent).toBe(70);
    expect(result.answerCount).toBe(2);
  });

  it("returns null, not 0, when there are no rating answers yet", () => {
    const result = calculateIndirectAttainment([], 2);
    expect(result.indirectPercent).toBeNull();
    expect(result.answerCount).toBe(0);
  });
});
