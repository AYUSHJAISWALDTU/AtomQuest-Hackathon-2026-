import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { db, users as usersTable, goalSheets, cycles } from "@/lib/db";
import { ShareForm } from "./ShareForm";

export default async function SharePage() {
  const user = await requireUser();
  if (user.role !== "manager") redirect("/dashboard");

  const team = await db.select().from(usersTable).where(eq(usersTable.managerId, user.id));
  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  const sheets = cycle && team.length
    ? await db.select().from(goalSheets).where(and(eq(goalSheets.cycleId, cycle.id)))
    : [];

  return <ShareForm team={team.map((t) => ({ ...t, status: sheets.find((s) => s.userId === t.id)?.status || "draft" }))} />;
}
