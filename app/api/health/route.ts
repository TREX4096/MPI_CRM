import { prisma } from "@/lib/prisma/client";

/** Unauthenticated liveness/readiness check (PLAN.md section 32). Reveals no internal detail on failure. */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    return Response.json({ status: "error" }, { status: 503 });
  }

  return Response.json({ status: "ok", timestamp: new Date().toISOString() });
}
