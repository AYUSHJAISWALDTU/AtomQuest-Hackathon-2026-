import { redirect } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { db, goalSheets, goals as goalsTable, achievements, cycles } from "@/lib/db";
import { eq, and, inArray } from "drizzle-orm";
import { Stat, StatusBadge, PageHeading, EmptyState } from "@/components/ui";
import { QUARTERS, TOTAL_WEIGHT } from "@/lib/constants";
import { computeScore, overallScore } from "@/lib/score";
import { ClipboardList } from "lucide-react";

export default async function EmployeeDashboard() {
  const user = await requireUser();
  if (user.role !== "employee") {
    if (user.role === "manager") redirect("/team");
    if (user.role === "admin") redirect("/admin/cycle");
  }

  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  const [sheet] = cycle
    ? await db.select().from(goalSheets).where(and(eq(goalSheets.userId, user.id), eq(goalSheets.cycleId, cycle.id))).limit(1)
    : [];

  const sheetGoals = sheet
    ? await db.select().from(goalsTable).where(eq(goalsTable.sheetId, sheet.id))
    : [];

  const achs = sheetGoals.length
    ? await db.select().from(achievements).where(inArray(achievements.goalId, sheetGoals.map((g) => g.id)))
    : [];

  const goalsWithAch = sheetGoals.map((g) => ({
    ...g,
    achievements: achs.filter((a) => a.goalId === g.id),
  }));

  const totalWeight = sheetGoals.reduce((s, g) => s + g.weightage, 0);
  const score = overallScore(goalsWithAch);

  return (
    <div>
      <PageHeading title={`Welcome, ${user.name.split(" ")[0]}`} subtitle="Here's your goal sheet at a glance." />

      <div className="grid md:grid-cols-4 gap-3 mb-6">
        <Stat label="Goals" value={sheetGoals.length} sub="of 8 max" />
        <Stat label="Weightage" value={`${totalWeight}%`} sub={totalWeight === TOTAL_WEIGHT ? "Valid" : "Must total 100%"} tone={totalWeight === TOTAL_WEIGHT ? "good" : "warn"} />
        <Stat label="Status" value={<span className="capitalize">{sheet?.status || "draft"}</span>} sub="Current cycle" />
        <Stat label="Overall Score" value={score != null ? `${score}%` : "—"} sub="Tracking only" />
      </div>

      <div className="card">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <h2 className="text-base font-medium">My Goals</h2>
          <div className="flex items-center gap-3">
            {sheet && <StatusBadge status={sheet.status} />}
            <Link href="/goals" className="text-sm text-emerald-700 hover:underline">Open goal sheet →</Link>
          </div>
        </div>
        {sheetGoals.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No goals yet" description="Start by creating your goal sheet."
            action={<Link href="/goals" className="btn-primary">Create Goals</Link>} />
        ) : (
          <div className="divide-y divide-stone-200">
            {goalsWithAch.map((g) => (
              <div key={g.id} className="px-5 py-3 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{g.title}</div>
                  <div className="text-xs text-stone-500">{g.thrustArea} · Target: {g.target} · {g.weightage}%</div>
                </div>
                <div className="flex items-center gap-1.5">
                  {QUARTERS.map((q) => {
                    const a = g.achievements.find((x) => x.quarter === q.id);
                    const s = computeScore(g, a);
                    return (
                      <div key={q.id} title={`${q.label}: ${s != null ? s + "%" : "no data"}`}
                        className={`w-7 h-7 rounded grid place-items-center text-[10px] font-medium
                          ${s != null ? (s >= 100 ? "bg-emerald-100 text-emerald-800" : s >= 70 ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800") : "bg-stone-100 text-stone-400"}`}>
                        {s != null ? s : q.label.slice(1)}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
