import * as z from "zod";

export const AttendanceStatusFormSchema = z.object({
  code: z.string().trim().min(1, "Enter a code.").max(30),
  name: z.string().trim().min(2, "Enter a name."),
  countsAsPresent: z.coerce.boolean(),
});

export const CreateAttendanceSessionSchema = z.object({
  sessionDate: z.string().min(1, "Choose a date."),
  periodLabel: z.string().trim().optional().or(z.literal("")),
});

export const AttendanceMarkSchema = z.object({
  studentId: z.string().trim().min(1),
  statusId: z.string().trim().min(1),
});
