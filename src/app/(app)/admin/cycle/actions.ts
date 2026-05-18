"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, cycles, goalSheets, goals } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

const phaseSchema = z.enum(["goal_setting", "q1", "q2", "q3", "q4"]);

export async function setCyclePhase(phase: string) {
  const admin = await requireRole(["admin"]);
  const parsed = phaseSchema.safeParse(phase);
  if (!parsed.success) return { error: "Invalid phase" };
  const [active] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  if (!active) return { error: "No active cycle" };
  await db.update(cycles).set({ phase: parsed.data }).where(eq(cycles.id, active.id));
  await logAudit(admin.id, "cycle_change", null, { phase: parsed.data });
  revalidatePath("/admin/cycle");
  return { ok: true };
}

export async function setCycleYear(year: number) {
  const admin = await requireRole(["admin"]);
  if (!year || year < 2020 || year > 2100) return { error: "Invalid year" };
  await db.update(cycles).set({ isActive: false });
  const existing = await db.select().from(cycles).where(eq(cycles.year, year)).limit(1);
  if (existing.length) {
    await db.update(cycles).set({ isActive: true }).where(eq(cycles.id, existing[0].id));
  } else {
    await db.insert(cycles).values({ year, phase: "goal_setting", isActive: true });
  }
  await logAudit(admin.id, "cycle_change", null, { year });
  revalidatePath("/admin/cycle");
  return { ok: true };
}

export async function unlockSheet(sheetId: string) {
  const admin = await requireRole(["admin"]);
  const [sheet] = await db.select().from(goalSheets).where(eq(goalSheets.id, sheetId)).limit(1);
  if (!sheet) return { error: "Not found" };
  await db.update(goalSheets).set({ status: "draft", approvedAt: null, approvedBy: null }).where(eq(goalSheets.id, sheetId));
  await db.update(goals).set({ locked: false }).where(eq(goals.sheetId, sheetId));
  await logAudit(admin.id, "goal_unlock", sheet.userId, {});
  revalidatePath("/admin/unlock");
  return { ok: true };
}
