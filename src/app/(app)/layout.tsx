import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { db, cycles } from "@/lib/db";
import { eq } from "drizzle-orm";
import { Shell } from "@/components/Shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [cycle] = await db.select().from(cycles).where(eq(cycles.isActive, true)).limit(1);

  return (
    <Shell user={user} cyclePhase={cycle?.phase || "goal_setting"} cycleYear={cycle?.year || new Date().getFullYear()}>
      {children}
    </Shell>
  );
}
