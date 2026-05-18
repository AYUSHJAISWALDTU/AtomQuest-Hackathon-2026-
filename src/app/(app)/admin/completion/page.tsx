import { redirect } from "next/navigation";
import { eq, and, inArray } from "drizzle-orm";
import { Check } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db, users as usersTable, goalSheets, goals as goalsTable, achievements, cycles } from "@/lib/db";
import { Stat, StatusBadge, PageHeading } from "@/components/ui";
import CompletionChart from "./CompletionChart";
import { QUARTERS } from "@/lib/constants";
import { overallScore } from "@/lib/score";

export default async function CompletionPage() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");

  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  const employees = await db.select().from(usersTable).where(eq(usersTable.role, "employee"));
  const managers = await db.select().from(usersTable).where(eq(usersTable.role, "manager"));

  const sheets = cycle ? await db.select().from(goalSheets).where(eq(goalSheets.cycleId, cycle.id)) : [];
  const allGoals = sheets.length ? await db.select().from(goalsTable).where(inArray(goalsTable.sheetId, sheets.map((s) => s.id))) : [];
  const allAchs = allGoals.length ? await db.select().from(achievements).where(inArray(achievements.goalId, allGoals.map((g) => g.id))) : [];

  const submittedCount = employees.filter((e) => ["submitted", "approved"].includes(sheets.find((s) => s.userId === e.id)?.status ?? "")).length;
  const approvedCount = employees.filter((e) => sheets.find((s) => s.userId === e.id)?.status === "approved").length;
  const submittedPct = employees.length ? Math.round((submittedCount / employees.length) * 100) : 0;
  const approvedPct = employees.length ? Math.round((approvedCount / employees.length) * 100) : 0;

  const quarterStats = QUARTERS.map((q) => {
    const filed = employees.filter((e) => {
      const sheet = sheets.find((s) => s.userId === e.id);
      if (!sheet) return false;
      const sheetGoalIds = allGoals.filter((g) => g.sheetId === sheet.id).map((g) => g.id);
      return allAchs.some((a) => sheetGoalIds.includes(a.goalId) && a.quarter === q.id && a.actual);
    }).length;
    return { ...q, filed, pct: employees.length ? Math.round((filed / employees.length) * 100) : 0 };
  });

  const chartData = quarterStats.map((q) => ({
    name: q.label,
    pct: q.pct,
    filed: q.filed,
    total: employees.length,
    window: q.window,
  }));

  return (
    <div>
      <PageHeading title="Completion Dashboard" subtitle="Real-time view of cycle progress." />

      <div className="grid md:grid-cols-4 gap-3 mb-6">
        <Stat label="Employees" value={employees.length} sub="Active" />
        <Stat label="Goals submitted" value={`${submittedPct}%`} sub={`${submittedCount} of ${employees.length}`} />
        <Stat label="Goals approved" value={`${approvedPct}%`} sub="Locked & active" tone="good" />
        <Stat label="Managers" value={managers.length} sub="Reviewing" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-medium">Quarterly check-in completion</h2>
            <span className="text-xs text-stone-500">Completion % by quarter</span>
          </div>
          <CompletionChart data={chartData} />
        </div>

        <div className="card p-5">
          <h2 className="text-base font-medium mb-4">Quarter snapshot</h2>
          <div className="space-y-3">
            {quarterStats.map((q) => (
              <div key={q.id}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{q.label} · {q.window}</span>
                  <span className="text-stone-600">{q.filed}/{employees.length} · {q.pct}%</span>
                </div>
                <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600" style={{ width: `${q.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200 font-medium">Per-employee progress</div>
        <table className="w-full text-sm">
          <thead className="bg-stone-50 border-b border-stone-200">
            <tr>
              <th className="th">Employee</th>
              <th className="th">Status</th>
              <th className="th">Goals</th>
              {QUARTERS.map((q) => <th key={q.id} className="th text-center">{q.label}</th>)}
              <th className="th">Overall</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {employees.map((e) => {
              const sheet = sheets.find((s) => s.userId === e.id);
              const memberGoals = sheet ? allGoals.filter((g) => g.sheetId === sheet.id) : [];
              const enriched = memberGoals.map((g) => ({ ...g, achievements: allAchs.filter((a) => a.goalId === g.id) }));
              return (
                <tr key={e.id}>
                  <td className="td">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-stone-900 text-white text-xs grid place-items-center font-medium">{e.initials}</div>
                      <div>
                        <div className="font-medium">{e.name}</div>
                        <div className="text-xs text-stone-500">{e.department}</div>
                      </div>
                    </div>
                  </td>
                  <td className="td"><StatusBadge status={sheet?.status || "draft"} /></td>
                  <td className="td">{memberGoals.length}</td>
                  {QUARTERS.map((q) => {
                    const filed = enriched.some((g) => g.achievements.some((a) => a.quarter === q.id && a.actual));
                    return (
                      <td key={q.id} className="td text-center">
                        {filed ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <span className="text-stone-300">—</span>}
                      </td>
                    );
                  })}
                  <td className="td font-medium">{overallScore(enriched) != null ? `${overallScore(enriched)}%` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
