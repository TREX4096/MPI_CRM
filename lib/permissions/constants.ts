/**
 * Canonical permission codes (PLAN.md section 5.3) and the three bootstrap
 * administrator roles (PLAN.md section 5.1-5.2). Every protected server
 * action and route must check one of these codes — menu visibility alone
 * is never a security boundary (PLAN.md 5.3, "Do not rely on hidden menu
 * items for security").
 */

export const PERMISSIONS = {
  USERS_READ: "users.read",
  USERS_CREATE: "users.create",
  USERS_UPDATE: "users.update",
  USERS_DEACTIVATE: "users.deactivate",
  ROLES_MANAGE: "roles.manage",

  INSTITUTION_MANAGE: "institution.manage",
  DEPARTMENTS_MANAGE: "departments.manage",

  ACADEMIC_SESSIONS_MANAGE: "academic.sessions.manage",
  ACADEMIC_PROGRAMMES_MANAGE: "academic.programmes.manage",
  ACADEMIC_SUBJECTS_MANAGE: "academic.subjects.manage",
  FACULTY_MANAGE: "faculty.manage",
  FACULTY_ASSIGN: "faculty.assign",
  STUDENTS_MANAGE: "students.manage",
  STUDENTS_READ_DEPARTMENT: "students.read_department",

  ATTENDANCE_MARK: "attendance.mark",
  ATTENDANCE_APPROVE_CORRECTION: "attendance.approve_correction",

  ASSESSMENT_CREATE: "assessment.create",
  MARKS_ENTER: "marks.enter",
  MARKS_PUBLISH: "marks.publish",

  OBE_CO_MANAGE: "obe.co.manage",
  OBE_PO_MANAGE: "obe.po.manage",
  OBE_MAPPING_MANAGE: "obe.mapping.manage",
  OBE_ATTAINMENT_CALCULATE: "obe.attainment.calculate",
  OBE_ATTAINMENT_APPROVE: "obe.attainment.approve",

  REPORTS_GENERATE: "reports.generate",
  AUDIT_READ: "audit.read",
  SYSTEM_SETTINGS_MANAGE: "system.settings.manage",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_CODES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ACADEMIC_ADMIN: "ACADEMIC_ADMIN",
  OBE_ADMIN: "OBE_ADMIN",
  PRINCIPAL: "PRINCIPAL",
  HOD: "HOD",
  FACULTY: "FACULTY",
  STUDENT: "STUDENT",
} as const;

export type RoleCode = (typeof ROLE_CODES)[keyof typeof ROLE_CODES];

/** Seed-time only: which permissions each bootstrap role starts with. */
export const ROLE_PERMISSION_SEED: Record<RoleCode, PermissionCode[]> = {
  SUPER_ADMIN: Object.values(PERMISSIONS),
  ACADEMIC_ADMIN: [
    PERMISSIONS.ACADEMIC_SESSIONS_MANAGE,
    PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE,
    PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
    PERMISSIONS.FACULTY_MANAGE,
    PERMISSIONS.FACULTY_ASSIGN,
    PERMISSIONS.STUDENTS_MANAGE,
    PERMISSIONS.ATTENDANCE_APPROVE_CORRECTION,
    PERMISSIONS.ASSESSMENT_CREATE,
    PERMISSIONS.REPORTS_GENERATE,
    PERMISSIONS.USERS_READ,
  ],
  OBE_ADMIN: [
    PERMISSIONS.OBE_CO_MANAGE,
    PERMISSIONS.OBE_PO_MANAGE,
    PERMISSIONS.OBE_MAPPING_MANAGE,
    PERMISSIONS.OBE_ATTAINMENT_CALCULATE,
    PERMISSIONS.OBE_ATTAINMENT_APPROVE,
    PERMISSIONS.REPORTS_GENERATE,
    PERMISSIONS.USERS_READ,
  ],
  PRINCIPAL: [PERMISSIONS.REPORTS_GENERATE, PERMISSIONS.AUDIT_READ, PERMISSIONS.USERS_READ],
  HOD: [
    PERMISSIONS.STUDENTS_READ_DEPARTMENT,
    PERMISSIONS.ATTENDANCE_APPROVE_CORRECTION,
    PERMISSIONS.OBE_ATTAINMENT_APPROVE,
    PERMISSIONS.REPORTS_GENERATE,
  ],
  FACULTY: [
    PERMISSIONS.ATTENDANCE_MARK,
    PERMISSIONS.ASSESSMENT_CREATE,
    PERMISSIONS.MARKS_ENTER,
    PERMISSIONS.OBE_CO_MANAGE,
  ],
  STUDENT: [],
};
