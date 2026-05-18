import { redirect } from "next/navigation";
import { eq, and, inArray } from "drizzle-orm";
import { Lock, AlertTriangle } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db, users as usersTable, goalSheets, goals as goalsTable, cycles } from "@/lib/db";
import { PageHeading, EmptyState } from "@/components/ui";
import { UnlockClient } from "./UnlockClient";

export default async function UnlockPage() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");

  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  const employees = await db.select().from(usersTable).where(eq(usersTable.role, "employee"));

  const sheets = cycle
    ? await db.select().from(goalSheets).where(and(eq(goalSheets.cycleId, cycle.id), eq(goalSheets.status, "approved")))
    : [];

  const allGoals = sheets.length
    ? await db.select().from(goalsTable).where(inArray(goalsTable.sheetId, sheets.map((s) => s.id)))
    : [];

  const rows = sheets.map((s) => ({
    sheet: s,
    user: employees.find((e) => e.id === s.userId)!,
    goalCount: allGoals.filter((g) => g.sheetId === s.id).length,
  })).filter((r) => r.user);

  return (
    <div>
      <PageHeading title="Unlock Goal Sheets" subtitle="Admin override to reopen approved sheets for edits. Action is logged in the audit trail." />

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 mb-6">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-900">
          Use sparingly — unlocking reverts the sheet to draft state. The employee will need to resubmit and the manager will need to re-approve.
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Lock} title="No approved sheets to unlock" />
      ) : (
        <UnlockClient rows={rows as any} />
      )}
    </div>
  );
}
