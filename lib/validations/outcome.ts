import * as z from "zod";

export const BLOOM_LEVEL_VALUES = [
  "REMEMBER",
  "UNDERSTAND",
  "APPLY",
  "ANALYSE",
  "EVALUATE",
  "CREATE",
] as const;

export const OutcomeStatusTransitionValues = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "ARCHIVED",
] as const;

export const FrameworkVersionFormSchema = z.object({
  versionLabel: z.string().trim().min(1, "Enter a version label, e.g. v1."),
  sessionId: z.string().trim().optional().or(z.literal("")),
});

export const ProgrammeOutcomeFormSchema = z.object({
  frameworkVersionId: z.string().trim().min(1),
  code: z.string().trim().min(1, "Enter a code, e.g. PO1."),
  description: z.string().trim().min(10, "Describe the outcome (at least 10 characters)."),
});

export const ProgrammeSpecificOutcomeFormSchema = z.object({
  frameworkVersionId: z.string().trim().min(1),
  code: z.string().trim().min(1, "Enter a code, e.g. PSO1."),
  description: z.string().trim().min(10, "Describe the outcome (at least 10 characters)."),
});

export const CourseOutcomeFormSchema = z.object({
  subjectId: z.string().trim().min(1),
  code: z.string().trim().min(1, "Enter a code, e.g. CO1."),
  description: z.string().trim().min(10, "Describe the outcome (at least 10 characters)."),
  bloomLevel: z.enum(BLOOM_LEVEL_VALUES).optional().or(z.literal("")),
});

export const MappingCellSchema = z.object({
  outcomeId: z.string().trim().min(1),
  strength: z.coerce.number().int().min(0).max(3),
});
