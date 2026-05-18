import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { db, cycles } from "@/lib/db";
import { CycleClient } from "./CycleClient";

export default async function CyclePage() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");
  const [active] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);
  return <CycleClient activePhase={active?.phase || "goal_setting"} activeYear={active?.year || new Date().getFullYear()} />;
}
