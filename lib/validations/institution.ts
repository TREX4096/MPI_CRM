import * as z from "zod";

export const InstitutionFormSchema = z.object({
  legalName: z.string().trim().min(2, "Enter the institution's legal name."),
  shortName: z.string().trim().min(2, "Enter a short name."),
  websiteUrl: z.string().trim().url("Enter a valid URL.").optional().or(z.literal("")),
  affiliation: z.string().trim().optional().or(z.literal("")),
  approvalBody: z.string().trim().optional().or(z.literal("")),
  address: z.string().trim().optional().or(z.literal("")),
  contactEmail: z.email("Enter a valid email.").optional().or(z.literal("")),
  contactPhone: z.string().trim().optional().or(z.literal("")),
  establishedYear: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter a 4-digit year.")
    .optional()
    .or(z.literal("")),
});

export type InstitutionFormValues = z.infer<typeof InstitutionFormSchema>;
