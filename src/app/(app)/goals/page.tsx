import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { db, goalSheets, goals as goalsTable, cycles } from "@/lib/db";
import { eq, and } from "drizzle-orm";
import { GoalSheetClient } from "./GoalSheetClient";

export default async function GoalsPage() {
  const user = await requireUser();
  if (user.role !== "employee") redirect("/dashboard");

  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  if (!cycle) return <div>No active cycle. Ask admin to start one.</div>;

  let [sheet] = await db.select().from(goalSheets)
    .where(and(eq(goalSheets.userId, user.id), eq(goalSheets.cycleId, cycle.id))).limit(1);

  if (!sheet) {
    [sheet] = await db.insert(goalSheets).values({ userId: user.id, cycleId: cycle.id, status: "draft" }).returning();
  }

  const sheetGoals = await db.select().from(goalsTable).where(eq(goalsTable.sheetId, sheet.id));

  return <GoalSheetClient sheet={sheet} initialGoals={sheetGoals} cycleYear={cycle.year} />;
}
