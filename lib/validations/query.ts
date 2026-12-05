import * as z from "zod";

export const AskQuerySchema = z.object({
  message: z.string().trim().min(5, "Enter your question (at least 5 characters)."),
});

export const RespondQuerySchema = z.object({
  response: z.string().trim().min(2, "Enter a response."),
});
