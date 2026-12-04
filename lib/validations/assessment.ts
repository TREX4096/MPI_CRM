import * as z from "zod";

export const AssessmentCategoryFormSchema = z.object({
  code: z.string().trim().min(1, "Enter a code.").max(30),
  name: z.string().trim().min(2, "Enter a name."),
});

const decimalString = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Enter a number, e.g. 20 or 7.5.");

export const AssessmentFormSchema = z.object({
  categoryId: z.string().trim().min(1, "Choose a category."),
  name: z.string().trim().min(2, "Enter a name."),
  maxMarks: decimalString,
  passingMarks: decimalString.optional().or(z.literal("")),
  weightagePercent: decimalString.optional().or(z.literal("")),
  assessmentDate: z.string().optional().or(z.literal("")),
});

export const QuestionFormSchema = z.object({
  code: z.string().trim().min(1, "Enter a code, e.g. Q1."),
  text: z.string().trim().min(3, "Enter the question text."),
  questionType: z.string().trim().optional().or(z.literal("")),
  maxMarks: decimalString,
  bloomLevel: z
    .enum(["REMEMBER", "UNDERSTAND", "APPLY", "ANALYSE", "EVALUATE", "CREATE"])
    .optional()
    .or(z.literal("")),
});

export const QuestionOutcomeMappingFormSchema = z.object({
  courseOutcomeId: z.string().trim().min(1, "Choose a course outcome."),
  allocatedMarks: decimalString,
});
