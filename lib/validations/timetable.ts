import * as z from "zod";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const CreateTimetableEntrySchema = z
  .object({
    sectionId: z.string().trim().min(1),
    subjectId: z.string().trim().min(1, "Choose a subject."),
    dayOfWeek: z.coerce.number().int().min(0).max(6),
    startTime: z.string().regex(TIME_PATTERN, "Use HH:mm, e.g. 09:00."),
    endTime: z.string().regex(TIME_PATTERN, "Use HH:mm, e.g. 10:00."),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "End time must be after start time.",
    path: ["endTime"],
  });

export const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
