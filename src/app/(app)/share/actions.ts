"use server";

import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { db, goalSheets, goals, cycles, users } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { TOTAL_WEIGHT } from "@/lib/constants";
import { randomUUID } from "crypto";

const shareInput = z.object({
  thrustArea: z.string().min(1),
  title: z.string().min(1).max(200),
  target: z.string().min(1),
  uomType: z.enum(["min", "max", "timeline", "zero"]),
  weightage: z.coerce.number().int().min(10).max(100),
  recipients: z.array(z.string().uuid()).min(1),
});

export async function pushSharedGoal(input: z.infer<typeof shareInput>) {
  const mgr = await requireRole(["manager"]);
  const parsed = shareInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  if (!cycle) return { error: "No active cycle" };

  // Verify recipients are direct reports
  const team = await db.select().from(users).where(eq(users.managerId, mgr.id));
  const teamIds = new Set(team.map((t) => t.id));
  for (const rid of parsed.data.recipients) {
    if (!teamIds.has(rid)) return { error: "Recipient not in your team" };
  }

  const sharedFromId = randomUUID();
  let pushed = 0, skipped = 0;
  for (const rid of parsed.data.recipients) {
    let [sheet] = await db.select().from(goalSheets).where(and(eq(goalSheets.userId, rid), eq(goalSheets.cycleId, cycle.id))).limit(1);
    if (!sheet) [sheet] = await db.insert(goalSheets).values({ userId: rid, cycleId: cycle.id, status: "draft" }).returning();
    if (sheet.status === "approved") { skipped++; continue; }

    const existing = await db.select().from(goals).where(eq(goals.sheetId, sheet.id));
    const newTotal = existing.reduce((s, g) => s + g.weightage, 0) + parsed.data.weightage;
    if (newTotal > TOTAL_WEIGHT) { skipped++; continue; }

    await db.insert(goals).values({
      sheetId: sheet.id,
      thrustArea: parsed.data.thrustArea,
      title: parsed.data.title,
      uomType: parsed.data.uomType,
      target: parsed.data.target,
      weightage: parsed.data.weightage,
      isShared: true,
      sharedFromId,
    });
    await logAudit(mgr.id, "shared_goal_push", rid, { title: parsed.data.title });
    pushed++;
  }

  revalidatePath("/share");
  revalidatePath("/team");
  return { ok: true, pushed, skipped };
}
