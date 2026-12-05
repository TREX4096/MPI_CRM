import "server-only";
import { prisma } from "@/lib/prisma/client";

/**
 * Fire-and-forget by design -- a notification is a courtesy, not part of
 * the transaction it's reporting on. A failure here must never roll back
 * or block the actual mutation it's describing.
 */
export async function createNotification({
  userId,
  type,
  title,
  body,
  linkPath,
}: {
  userId: string;
  type: string;
  title: string;
  body?: string;
  linkPath?: string;
}) {
  try {
    await prisma.notification.create({
      data: { userId, type, title, body, linkPath },
    });
  } catch {
    // Never let a notification failure surface as the caller's own error.
  }
}
