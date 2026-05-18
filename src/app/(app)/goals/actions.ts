"use server";

import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { db, goalSheets, goals, cycles, users } from "@/lib/db";
import { requireUser, requireRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { MAX_GOALS, MIN_WEIGHT, TOTAL_WEIGHT } from "@/lib/constants";

const goalInput = z.object({
  thrustArea: z.string().min(1, "Thrust area is required"),
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(1000).optional().default(""),
  uomType: z.enum(["min", "max", "timeline", "zero"]),
  target: z.string().min(1, "Target is required"),
  weightage: z.coerce.number().int().min(MIN_WEIGHT, `Minimum weightage is ${MIN_WEIGHT}%`).max(100),
});

async function getMyDraftSheet(userId: string) {
  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  if (!cycle) throw new Error("No active cycle");

  let [sheet] = await db.select().from(goalSheets)
    .where(and(eq(goalSheets.userId, userId), eq(goalSheets.cycleId, cycle.id))).limit(1);

  if (!sheet) {
    [sheet] = await db.insert(goalSheets).values({ userId, cycleId: cycle.id, status: "draft" }).returning();
  }
  return sheet;
}

export async function createGoal(formData: FormData) {
  const user = await requireUser();
  const parsed = goalInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const sheet = await getMyDraftSheet(user.id);
  if (sheet.status !== "draft" && sheet.status !== "returned") {
    return { error: "Goal sheet is locked. Contact admin to unlock." };
  }

  const existing = await db.select().from(goals).where(eq(goals.sheetId, sheet.id));
  if (existing.length >= MAX_GOALS) return { error: `Maximum ${MAX_GOALS} goals allowed` };

  const newTotal = existing.reduce((s, g) => s + g.weightage, 0) + parsed.data.weightage;
  if (newTotal > TOTAL_WEIGHT) return { error: `Total weightage would be ${newTotal}%. Max ${TOTAL_WEIGHT}%` };

  await db.insert(goals).values({ ...parsed.data, sheetId: sheet.id });
  await logAudit(user.id, "goal_create", user.id, { title: parsed.data.title });
  revalidatePath("/goals");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateGoal(goalId: string, formData: FormData) {
  const user = await requireUser();
  const parsed = goalInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const [goal] = await db.select().from(goals).where(eq(goals.id, goalId)).limit(1);
  if (!goal) return { error: "Goal not found" };

  const [sheet] = await db.select().from(goalSheets).where(eq(goalSheets.id, goal.sheetId)).limit(1);
  if (sheet.userId !== user.id) return { error: "Forbidden" };
  if (sheet.status !== "draft" && sheet.status !== "returned") return { error: "Goal sheet is locked" };
  if (goal.isShared) return { error: "Shared goal — only weightage editable via shared sync" };

  const siblings = await db.select().from(goals).where(eq(goals.sheetId, sheet.id));
  const newTotal = siblings.reduce((s, g) => s + (g.id === goalId ? parsed.data.weightage : g.weightage), 0);
  if (newTotal > TOTAL_WEIGHT) return { error: `Total weightage would be ${newTotal}%. Max ${TOTAL_WEIGHT}%` };

  await db.update(goals).set(parsed.data).where(eq(goals.id, goalId));
  await logAudit(user.id, "goal_update", user.id, { title: parsed.data.title });
  revalidatePath("/goals");
  return { ok: true };
}

export async function deleteGoal(goalId: string) {
  const user = await requireUser();
  const [goal] = await db.select().from(goals).where(eq(goals.id, goalId)).limit(1);
  if (!goal) return { error: "Not found" };
  const [sheet] = await db.select().from(goalSheets).where(eq(goalSheets.id, goal.sheetId)).limit(1);
  if (sheet.userId !== user.id) return { error: "Forbidden" };
  if (sheet.status !== "draft" && sheet.status !== "returned") return { error: "Locked" };

  await db.delete(goals).where(eq(goals.id, goalId));
  await logAudit(user.id, "goal_delete", user.id, { title: goal.title });
  revalidatePath("/goals");
  return { ok: true };
}

export async function submitSheet() {
  const user = await requireUser();
  const sheet = await getMyDraftSheet(user.id);
  const sheetGoals = await db.select().from(goals).where(eq(goals.sheetId, sheet.id));

  if (sheetGoals.length === 0) return { error: "Add at least one goal" };
  const total = sheetGoals.reduce((s, g) => s + g.weightage, 0);
  if (total !== TOTAL_WEIGHT) return { error: `Total weightage must equal ${TOTAL_WEIGHT}% (currently ${total}%)` };

  await db.update(goalSheets)
    .set({ status: "submitted", submittedAt: new Date(), managerComment: null })
    .where(eq(goalSheets.id, sheet.id));
  await logAudit(user.id, "sheet_submit", user.id, { goalCount: sheetGoals.length });
  revalidatePath("/goals");
  revalidatePath("/approvals");
  return { ok: true };
}

// Manager actions
export async function approveSheet(sheetId: string) {
  const mgr = await requireRole(["manager"]);
  const [sheet] = await db.select().from(goalSheets).where(eq(goalSheets.id, sheetId)).limit(1);
  if (!sheet || sheet.status !== "submitted") return { error: "Not pending" };
  const [employee] = await db.select().from(users).where(eq(users.id, sheet.userId)).limit(1);
  if (employee.managerId !== mgr.id) return { error: "Not your report" };

  await db.update(goalSheets)
    .set({ status: "approved", approvedAt: new Date(), approvedBy: mgr.id })
    .where(eq(goalSheets.id, sheetId));
  await db.update(goals).set({ locked: true }).where(eq(goals.sheetId, sheetId));
  await logAudit(mgr.id, "sheet_approve", sheet.userId, {});
  revalidatePath("/approvals");
  revalidatePath("/team");
  return { ok: true };
}

export async function returnSheet(sheetId: string, comment: string) {
  const mgr = await requireRole(["manager"]);
  if (!comment.trim()) return { error: "Comment is required" };
  const [sheet] = await db.select().from(goalSheets).where(eq(goalSheets.id, sheetId)).limit(1);
  if (!sheet || sheet.status !== "submitted") return { error: "Not pending" };
  const [employee] = await db.select().from(users).where(eq(users.id, sheet.userId)).limit(1);
  if (employee.managerId !== mgr.id) return { error: "Not your report" };

  await db.update(goalSheets)
    .set({ status: "returned", managerComment: comment })
    .where(eq(goalSheets.id, sheetId));
  await logAudit(mgr.id, "sheet_return", sheet.userId, { reason: comment });
  revalidatePath("/approvals");
  return { ok: true };
}

export async function inlineEditGoal(goalId: string, target: string, weightage: number) {
  const mgr = await requireRole(["manager"]);
  const [goal] = await db.select().from(goals).where(eq(goals.id, goalId)).limit(1);
  if (!goal) return { error: "Not found" };
  const [sheet] = await db.select().from(goalSheets).where(eq(goalSheets.id, goal.sheetId)).limit(1);
  if (sheet.status !== "submitted") return { error: "Only during review" };
  const [employee] = await db.select().from(users).where(eq(users.id, sheet.userId)).limit(1);
  if (employee.managerId !== mgr.id) return { error: "Not your report" };

  await db.update(goals).set({ target, weightage }).where(eq(goals.id, goalId));
  await logAudit(mgr.id, "goal_update", sheet.userId, { title: goal.title, by: "manager" });
  revalidatePath("/approvals");
  return { ok: true };
}
