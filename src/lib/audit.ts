import { db, auditLog } from "@/lib/db";

export async function logAudit(
  actorId: string,
  action: string,
  targetUserId: string | null,
  details: Record<string, any> = {}
) {
  await db.insert(auditLog).values({
    actorId, action, targetUserId, details,
  });
}
