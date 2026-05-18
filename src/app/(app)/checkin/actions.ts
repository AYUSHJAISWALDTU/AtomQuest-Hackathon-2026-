"use server";

import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { db, achievements, goals, goalSheets, checkIns } from "@/lib/db";
import { requireUser, requireRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

const quarterEnum = z.enum(["q1", "q2", "q3", "q4"]);
const statusEnum = z.enum(["Not Started", "On Track", "Completed"]);

export async function upsertAchievement(
  goalId: string,
  quarter: string,
  actual: string,
  status: string
) {
  const user = await requireUser();
  const qz = quarterEnum.safeParse(quarter);
  if (!qz.success) return { error: "Invalid quarter" };
  const sz = statusEnum.safeParse(status);
  if (!sz.success) return { error: "Invalid status" };

  const [goal] = await db.select().from(goals).where(eq(goals.id, goalId)).limit(1);
  if (!goal) return { error: "Goal not found" };
  const [sheet] = await db.select().from(goalSheets).where(eq(goalSheets.id, goal.sheetId)).limit(1);
  if (sheet.userId !== user.id) return { error: "Forbidden" };
  if (sheet.status !== "approved") return { error: "Goals not approved yet" };

  const existing = await db.select().from(achievements)
    .where(and(eq(achievements.goalId, goalId), eq(achievements.quarter, qz.data))).limit(1);

  if (existing.length) {
    await db.update(achievements)
      .set({ actual, status: sz.data, updatedAt: new Date() })
      .where(eq(achievements.id, existing[0].id));
  } else {
    await db.insert(achievements).values({ goalId, quarter: qz.data, actual, status: sz.data });
  }
  await logAudit(user.id, "checkin_submit", user.id, { quarter, goal: goal.title });
  revalidatePath("/checkin");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function saveManagerCheckin(sheetId: string, quarter: string, comment: string) {
  const mgr = await requireRole(["manager"]);
  const qz = quarterEnum.safeParse(quarter);
  if (!qz.success) return { error: "Invalid quarter" };
  if (!comment.trim()) return { error: "Comment is required" };

  const existing = await db.select().from(checkIns)
    .where(and(eq(checkIns.sheetId, sheetId), eq(checkIns.quarter, qz.data))).limit(1);
  if (existing.length) {
    await db.update(checkIns).set({ comment, completedAt: new Date(), managerId: mgr.id })
      .where(eq(checkIns.id, existing[0].id));
  } else {
    await db.insert(checkIns).values({ sheetId, quarter: qz.data, managerId: mgr.id, comment });
  }
  const [sheet] = await db.select().from(goalSheets).where(eq(goalSheets.id, sheetId)).limit(1);
  await logAudit(mgr.id, "mgr_checkin", sheet?.userId, { quarter });
  revalidatePath("/checkin-review");
  return { ok: true };
}
