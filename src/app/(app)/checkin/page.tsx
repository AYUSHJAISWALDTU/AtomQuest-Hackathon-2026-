import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { db, goalSheets, goals as goalsTable, achievements, cycles } from "@/lib/db";
import { eq, and, inArray } from "drizzle-orm";
import { Lock } from "lucide-react";
import { EmptyState, PageHeading } from "@/components/ui";
import { CheckinClient } from "./CheckinClient";

export default async function CheckinPage() {
  const user = await requireUser();
  if (user.role !== "employee") redirect("/dashboard");

  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  if (!cycle) return <div>No active cycle.</div>;

  const [sheet] = await db.select().from(goalSheets)
    .where(and(eq(goalSheets.userId, user.id), eq(goalSheets.cycleId, cycle.id))).limit(1);

  if (!sheet || sheet.status !== "approved") {
    return (
      <div>
        <PageHeading title="Quarterly Check-in" />
        <EmptyState icon={Lock} title="Check-in not yet available"
          description={`Your goal sheet must be approved by your manager first. Current status: ${sheet?.status || "draft"}`} />
      </div>
    );
  }

  const sheetGoals = await db.select().from(goalsTable).where(eq(goalsTable.sheetId, sheet.id));
  const achs = sheetGoals.length
    ? await db.select().from(achievements).where(inArray(achievements.goalId, sheetGoals.map((g) => g.id)))
    : [];

  return <CheckinClient goals={sheetGoals} achievements={achs} cyclePhase={cycle.phase} />;
}
