import { redirect } from "next/navigation";
import { eq, and, inArray } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { db, users as usersTable, goalSheets, goals as goalsTable, cycles } from "@/lib/db";
import { PageHeading, EmptyState } from "@/components/ui";
import { CheckCircle2 } from "lucide-react";
import { ApprovalsClient } from "./ApprovalsClient";

export default async function ApprovalsPage() {
  const user = await requireUser();
  if (user.role !== "manager") redirect("/dashboard");

  const team = await db.select().from(usersTable).where(eq(usersTable.managerId, user.id));
  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  if (!cycle || team.length === 0) {
    return (
      <div>
        <PageHeading title="Approval Queue" />
        <EmptyState icon={CheckCircle2} title="No team or active cycle" />
      </div>
    );
  }

  const pending = await db.select().from(goalSheets)
    .where(and(
      inArray(goalSheets.userId, team.map((t) => t.id)),
      eq(goalSheets.cycleId, cycle.id),
      eq(goalSheets.status, "submitted"),
    ));

  const allGoals = pending.length
    ? await db.select().from(goalsTable).where(inArray(goalsTable.sheetId, pending.map((s) => s.id)))
    : [];

  const enriched = pending.map((s) => ({
    sheet: s,
    member: team.find((t) => t.id === s.userId)!,
    goals: allGoals.filter((g) => g.sheetId === s.id),
  }));

  if (enriched.length === 0) {
    return (
      <div>
        <PageHeading title="Approval Queue" />
        <EmptyState icon={CheckCircle2} title="All caught up" description="No goal sheets pending your review." />
      </div>
    );
  }

  return <ApprovalsClient initialSheets={enriched} />;
}
