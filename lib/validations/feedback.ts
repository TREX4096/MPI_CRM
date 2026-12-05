import * as z from "zod";

export const FEEDBACK_TARGET_VALUES = ["NONE", "PO", "PSO"] as const;

export const CreateFeedbackFormSchema = z.object({
  programmeId: z.string().trim().min(1),
  title: z.string().trim().min(3, "Enter a title."),
  description: z.string().trim().optional().or(z.literal("")),
  target: z.enum(FEEDBACK_TARGET_VALUES),
  outcomeId: z.string().trim().optional().or(z.literal("")),
});

export const FEEDBACK_QUESTION_TYPE_VALUES = ["rating", "text"] as const;

export const CreateFeedbackQuestionSchema = z.object({
  formId: z.string().trim().min(1),
  text: z.string().trim().min(5, "Enter the question text."),
  type: z.enum(FEEDBACK_QUESTION_TYPE_VALUES),
  ratingScale: z.coerce.number().int().min(2).max(10).optional(),
});
