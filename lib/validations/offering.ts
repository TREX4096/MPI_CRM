import * as z from "zod";

export const OfferingFormSchema = z.object({
  sessionId: z.string().trim().min(1, "Choose a session."),
  sectionId: z.string().trim().optional().or(z.literal("")),
});

export const AssignFacultySchema = z.object({
  facultyId: z.string().trim().min(1, "Choose a faculty member."),
});

export const EnrollStudentSchema = z.object({
  studentId: z.string().trim().min(1, "Choose a student."),
});
