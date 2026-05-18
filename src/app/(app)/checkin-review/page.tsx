import { redirect } from "next/navigation";
import { eq, and, inArray } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { db, users as usersTable, goalSheets, goals as goalsTable, achievements, checkIns, cycles } from "@/lib/db";
import { PageHeading, EmptyState } from "@/components/ui";
import { ClipboardList } from "lucide-react";
import { CheckinReviewClient } from "./CheckinReviewClient";

export default async function CheckinReviewPage() {
  const user = await requireUser();
  if (user.role !== "manager") redirect("/dashboard");

  const team = await db.select().from(usersTable).where(eq(usersTable.managerId, user.id));
  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);

  if (team.length === 0 || !cycle) {
    return (
      <div>
        <PageHeading title="Check-in Review" />
        <EmptyState icon={ClipboardList} title="No team or active cycle" />
      </div>
    );
  }

  const sheets = await db.select().from(goalSheets)
    .where(and(
      inArray(goalSheets.userId, team.map((t) => t.id)),
      eq(goalSheets.cycleId, cycle.id),
      eq(goalSheets.status, "approved"),
    ));

  const allGoals = sheets.length
    ? await db.select().from(goalsTable).where(inArray(goalsTable.sheetId, sheets.map((s) => s.id)))
    : [];
  const allAchs = allGoals.length
    ? await db.select().from(achievements).where(inArray(achievements.goalId, allGoals.map((g) => g.id)))
    : [];
  const allCheckins = sheets.length
    ? await db.select().from(checkIns).where(inArray(checkIns.sheetId, sheets.map((s) => s.id)))
    : [];

  const data = sheets.map((s) => ({
    sheet: s,
    member: team.find((t) => t.id === s.userId)!,
    goals: allGoals.filter((g) => g.sheetId === s.id).map((g) => ({
      ...g,
      achievements: allAchs.filter((a) => a.goalId === g.id),
    })),
    checkIns: allCheckins.filter((c) => c.sheetId === s.id),
  }));

  if (data.length === 0) {
    return (
      <div>
        <PageHeading title="Check-in Review" />
        <EmptyState icon={ClipboardList} title="No approved goal sheets yet" description="Once you approve a team member's goals, you can review their quarterly check-ins here." />
      </div>
    );
  }

  return <CheckinReviewClient data={data as any} />;
}
