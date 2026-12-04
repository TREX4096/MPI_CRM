// Bootstrap seed: permissions, roles, role-permission wiring, and the three
// initial administrator accounts (PLAN.md section 5.1, 27.3 step 10).
//
// Run with: npx prisma db seed
// Safe to re-run: roles/permissions are upserted, and existing bootstrap
// admin emails are skipped rather than duplicated.
//
// Temporary passwords are printed to the console ONCE and never written to
// disk or committed — PLAN.md 5.1: "Do not commit real passwords to Git."

import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env" });
loadEnv({ path: ".env.local", override: true });

import crypto from "node:crypto";
import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { ROLE_CODES, ROLE_PERMISSION_SEED, PERMISSIONS } from "../lib/permissions/constants";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const ROLE_NAMES: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ACADEMIC_ADMIN: "Academic Admin",
  OBE_ADMIN: "OBE Admin",
  PRINCIPAL: "Principal",
  HOD: "HOD",
  FACULTY: "Faculty",
  STUDENT: "Student",
};

// Placeholder addresses per the project's own setup decision — swap for
// MPI's real admin emails before a pilot (PLAN.md section 38, item 16).
const BOOTSTRAP_ADMINS: { roleCode: string; email: string; fullName: string }[] = [
  { roleCode: ROLE_CODES.SUPER_ADMIN, email: "superadmin@mpipatna.local", fullName: "Super Administrator" },
  { roleCode: ROLE_CODES.ACADEMIC_ADMIN, email: "academicadmin@mpipatna.local", fullName: "Academic Administrator" },
  { roleCode: ROLE_CODES.OBE_ADMIN, email: "obeadmin@mpipatna.local", fullName: "OBE Administrator" },
];

function generateTemporaryPassword() {
  return crypto.randomBytes(16).toString("base64url");
}

async function main() {
  console.log("Seeding permissions...");
  for (const code of Object.values(PERMISSIONS)) {
    await prisma.permission.upsert({ where: { code }, update: {}, create: { code } });
  }

  console.log("Seeding roles...");
  const roleRecords: Record<string, { id: string }> = {};
  for (const code of Object.values(ROLE_CODES)) {
    const role = await prisma.role.upsert({
      where: { code },
      update: {},
      create: { code, name: ROLE_NAMES[code], isSystem: true },
    });
    roleRecords[code] = role;
  }

  console.log("Wiring role permissions...");
  for (const [roleCode, permissionCodes] of Object.entries(ROLE_PERMISSION_SEED)) {
    const role = roleRecords[roleCode];
    for (const permissionCode of permissionCodes) {
      const permission = await prisma.permission.findUniqueOrThrow({
        where: { code: permissionCode },
      });
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    console.warn(
      "\nSkipping bootstrap admin creation: SUPABASE_SERVICE_ROLE_KEY and/or " +
        "NEXT_PUBLIC_SUPABASE_URL are not set. Roles and permissions were seeded; " +
        "re-run this script after adding those to .env.local.",
    );
  } else {
    const admin = createSupabaseAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    console.log("\nCreating bootstrap administrators...");
    for (const bootstrap of BOOTSTRAP_ADMINS) {
      const existing = await prisma.userProfile.findUnique({ where: { email: bootstrap.email } });
      if (existing) {
        console.log(`  - ${bootstrap.email}: already exists, skipped.`);
        continue;
      }

      const temporaryPassword = generateTemporaryPassword();
      const { data, error } = await admin.auth.admin.createUser({
        email: bootstrap.email,
        password: temporaryPassword,
        email_confirm: true,
      });

      if (error || !data.user) {
        console.error(`  - ${bootstrap.email}: FAILED (${error?.message ?? "unknown error"})`);
        continue;
      }

      await prisma.userProfile.create({
        data: {
          supabaseUserId: data.user.id,
          email: bootstrap.email,
          fullName: bootstrap.fullName,
          roleAssignments: { create: { roleId: roleRecords[bootstrap.roleCode].id } },
        },
      });

      console.log(`  - ${bootstrap.email}: created. Temporary password: ${temporaryPassword}`);
    }
  }

  // Seeded once from facts actually observed on https://mpipatna.com/ and
  // confirmed by the project owner (PROGRESS.md "Open questions" log) --
  // not invented. Left alone on re-run so edits made through the
  // Institution Profile UI are never overwritten.
  let institution = await prisma.institution.findFirst();
  if (!institution) {
    console.log("\nSeeding institution profile...");
    institution = await prisma.institution.create({
      data: {
        legalName: "Magadh Professional Institute",
        shortName: "MPI",
        websiteUrl: "https://mpipatna.com/",
        affiliation: "Aryabhatta Knowledge University (AKU)",
        approvalBody: "AICTE",
        address: "Nasriganj, Danapur, Patna - 800012, Bihar, India",
        contactEmail: "magadhprofessionalinstitute@gmail.com",
        contactPhone: "+91 6202535382, +91 7004336634, +91 9234004413",
        establishedYear: 2019,
      },
    });
  } else {
    console.log("\nInstitution profile already exists, skipped.");
  }

  // Initial programme records straight from MPI's published course list
  // (PLAN.md section 1.1 / 8.1) -- not invented. PGDM's semester/trimester
  // term structure is explicitly left unconfirmed per PLAN.md 8.1.
  console.log("\nSeeding initial programmes...");
  const PROGRAMME_SEED = [
    {
      code: "BBA",
      name: "Bachelor of Business Administration",
      programmeType: "UG",
      durationYears: 3,
      semesterCount: 6,
    },
    {
      code: "BCA",
      name: "Bachelor of Computer Applications",
      programmeType: "UG",
      durationYears: 3,
      semesterCount: 6,
    },
    {
      code: "PGDM",
      name: "Post Graduate Diploma in Management",
      programmeType: "PG",
      durationYears: 2,
      semesterCount: null,
    },
  ] as const;

  for (const programme of PROGRAMME_SEED) {
    const existingProgramme = await prisma.programme.findFirst({
      where: { institutionId: institution.id, code: programme.code },
    });
    if (existingProgramme) {
      console.log(`  - ${programme.code}: already exists, skipped.`);
      continue;
    }
    await prisma.programme.create({
      data: { institutionId: institution.id, ...programme },
    });
    console.log(`  - ${programme.code}: created.`);
  }

  console.log("\nSeed complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
