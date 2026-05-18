import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { requireRole } from "@/lib/auth/session";
import { db, users as usersTable, goalSheets, goals as goalsTable, achievements, cycles } from "@/lib/db";
import { QUARTERS } from "@/lib/constants";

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

  const header = ["Employee", "Department", "Status", "Goals Count", "Submitted At", "Approved At"];
  for (const q of QUARTERS) header.push(`${q.label} Filed`);

  const rows: string[][] = [header];

  for (const e of employees) {
    const sheet = sheets.find((s) => s.userId === e.id);
    const memberGoals = sheet ? allGoals.filter((g) => g.sheetId === sheet.id) : [];
    const memberGoalIds = memberGoals.map((g) => g.id);
    const row = [
      e.name, e.department, sheet?.status || "draft", String(memberGoals.length),
      sheet?.submittedAt ? new Date(sheet.submittedAt).toISOString() : "",
      sheet?.approvedAt ? new Date(sheet.approvedAt).toISOString() : "",
    ];
    for (const q of QUARTERS) {
      const filed = allAchs.some((a) => memberGoalIds.includes(a.goalId) && a.quarter === q.id && a.actual);
      row.push(filed ? "Yes" : "No");
    }
    rows.push(row);
  }

  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="completion_report_FY${cycle?.year || ""}.csv"`,
    },
  });
}
