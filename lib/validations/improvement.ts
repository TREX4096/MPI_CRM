import * as z from "zod";

export const JustificationFormSchema = z.object({
  courseOutcomeId: z.string().trim().min(1),
  observation: z.string().trim().min(10, "Describe the observation (at least 10 characters)."),
  reason: z.string().trim().optional().or(z.literal("")),
});

export const ImprovementPlanFormSchema = z.object({
  justificationId: z.string().trim().min(1),
  objective: z.string().trim().min(5, "State the objective (at least 5 characters)."),
  proposedAction: z.string().trim().min(10, "Describe the proposed action (at least 10 characters)."),
  targetDate: z.string().trim().optional().or(z.literal("")),
  expectedResult: z.string().trim().optional().or(z.literal("")),
});

export const ImprovementActionFormSchema = z.object({
  improvementPlanId: z.string().trim().min(1),
  description: z.string().trim().min(5, "Describe the action (at least 5 characters)."),
});

export const CompletionEvidenceFormSchema = z.object({
  improvementActionId: z.string().trim().min(1),
  actionTaken: z.string().trim().min(10, "Describe the action taken (at least 10 characters)."),
  implementationDate: z.string().trim().optional().or(z.literal("")),
  outcomeObservation: z.string().trim().optional().or(z.literal("")),
});
