import { redirect } from "next/navigation";
import Link from "next/link";
import { eq, and, inArray } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { db, users as usersTable, goalSheets, goals as goalsTable, achievements, cycles } from "@/lib/db";
import { Stat, StatusBadge, PageHeading } from "@/components/ui";
import { overallScore } from "@/lib/score";

export default async function TeamPage() {
  const user = await requireUser();
  if (user.role !== "manager") redirect("/dashboard");

  const team = await db.select().from(usersTable).where(eq(usersTable.managerId, user.id));
  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);

  const sheets = cycle && team.length
    ? await db.select().from(goalSheets)
        .where(and(inArray(goalSheets.userId, team.map((t) => t.id)), eq(goalSheets.cycleId, cycle.id)))
    : [];

  const allGoals = sheets.length
    ? await db.select().from(goalsTable).where(inArray(goalsTable.sheetId, sheets.map((s) => s.id)))
    : [];

  const allAchs = allGoals.length
    ? await db.select().from(achievements).where(inArray(achievements.goalId, allGoals.map((g) => g.id)))
    : [];

  const enrich = team.map((m) => {
    const sheet = sheets.find((s) => s.userId === m.id);
    const memberGoals = allGoals.filter((g) => g.sheetId === sheet?.id);
    const withAchs = memberGoals.map((g) => ({ ...g, achievements: allAchs.filter((a) => a.goalId === g.id) }));
    return { user: m, sheet, goalCount: memberGoals.length, score: overallScore(withAchs) };
  });

  const pending = enrich.filter((e) => e.sheet?.status === "submitted").length;
  const approved = enrich.filter((e) => e.sheet?.status === "approved").length;

  return (
    <div>
      <PageHeading title="Team Dashboard" subtitle={`${team.length} direct reports · ${pending} pending approval${pending !== 1 ? "s" : ""}`} />

      <div className="grid md:grid-cols-3 gap-3 mb-6">
        <Stat label="Team members" value={team.length} sub="Direct reports" />
        <Stat label="Awaiting approval" value={pending} sub="Goal sheets" tone={pending > 0 ? "warn" : "good"} />
        <Stat label="Approved" value={approved} sub="Goals locked" tone="good" />
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <h2 className="text-base font-medium">My team</h2>
          {pending > 0 && <Link href="/approvals" className="text-sm text-emerald-700 hover:underline">Review approvals →</Link>}
        </div>
        <table className="w-full text-sm">
          <thead className="bg-stone-50 border-b border-stone-200">
            <tr>
              <th className="th">Member</th>
              <th className="th">Goals</th>
              <th className="th">Status</th>
              <th className="th">Overall</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {enrich.map((e) => (
              <tr key={e.user.id}>
                <td className="td">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-stone-900 text-white text-xs grid place-items-center font-medium">{e.user.initials}</div>
                    <div>
                      <div className="font-medium">{e.user.name}</div>
                      <div className="text-xs text-stone-500">{e.user.email}</div>
                    </div>
                  </div>
                </td>
                <td className="td text-stone-700">{e.goalCount}</td>
                <td className="td"><StatusBadge status={e.sheet?.status || "draft"} /></td>
                <td className="td font-medium">{e.score != null ? `${e.score}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
