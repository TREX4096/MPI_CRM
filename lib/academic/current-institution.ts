import "server-only";
import { prisma } from "@/lib/prisma/client";

/**
 * This app manages a single institution (PLAN.md's initial scope). Every
 * model that's institution-scoped (Department, Programme, Student, Faculty,
 * ...) looks it up through here rather than hardcoding an id.
 */
export async function getCurrentInstitution() {
  return prisma.institution.findFirst();
}

export const NO_INSTITUTION_ERROR =
  "Set up the institution profile first (Platform → Institution Profile).";
