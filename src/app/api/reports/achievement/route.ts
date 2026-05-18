import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { requireRole } from "@/lib/auth/session";
import { db, users as usersTable, goalSheets, goals as goalsTable, achievements, cycles } from "@/lib/db";
import { QUARTERS } from "@/lib/constants";
import { computeScore } from "@/lib/score";

function csvCell(v: any): string {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  try {
    await requireRole(["admin"]);
  } catch {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  const employees = await db.select().from(usersTable).where(eq(usersTable.role, "employee"));
  const sheets = cycle ? await db.select().from(goalSheets).where(eq(goalSheets.cycleId, cycle.id)) : [];
  const allGoals = sheets.length ? await db.select().from(goalsTable).where(inArray(goalsTable.sheetId, sheets.map((s) => s.id))) : [];
  const allAchs = allGoals.length ? await db.select().from(achievements).where(inArray(achievements.goalId, allGoals.map((g) => g.id))) : [];

  const header = ["Employee", "Department", "Goal", "Thrust Area", "UoM", "Target", "Weight%"];
  for (const q of QUARTERS) header.push(`${q.label} Actual`, `${q.label} Status`, `${q.label} Score`);

  const rows: string[][] = [header];

  for (const e of employees) {
    const sheet = sheets.find((s) => s.userId === e.id);
    if (!sheet) continue;
    const memberGoals = allGoals.filter((g) => g.sheetId === sheet.id);
    for (const g of memberGoals) {
      const row = [e.name, e.department, g.title, g.thrustArea, g.uomType, g.target, String(g.weightage)];
      for (const q of QUARTERS) {
        const a = allAchs.find((x) => x.goalId === g.id && x.quarter === q.id);
        const score = computeScore(g, a);
        row.push(a?.actual || "", a?.status || "", score != null ? String(score) : "");
      }
      rows.push(row);
    }
  }

  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="achievement_report_FY${cycle?.year || ""}.csv"`,
    },
  });
}
