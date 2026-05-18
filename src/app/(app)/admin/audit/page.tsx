import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { History } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db, auditLog, users as usersTable } from "@/lib/db";
import { PageHeading, EmptyState } from "@/components/ui";
import { ACTION_LABELS } from "@/lib/constants";

export default async function AuditPage() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");

  const entries = await db.select().from(auditLog).orderBy(desc(auditLog.ts)).limit(500);
  const allUsers = await db.select().from(usersTable);
  const userMap = Object.fromEntries(allUsers.map((u) => [u.id, u]));

  return (
    <div>
      <PageHeading title="Audit Trail" subtitle="Every change to a goal sheet is logged — who, what, when." />

      {entries.length === 0 ? (
        <EmptyState icon={History} title="No audit entries yet" description="Activity will appear here as users interact with the system." />
      ) : (
        <div className="card divide-y divide-stone-200">
          {entries.map((e) => {
            const actor = userMap[e.actorId];
            const target = e.targetUserId ? userMap[e.targetUserId] : null;
            return (
              <div key={e.id} className="px-5 py-3 flex items-center gap-4">
                <div className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm">
                    <span className="font-medium">{actor?.name || "Unknown"}</span>
                    <span className="text-stone-600"> · {ACTION_LABELS[e.action] || e.action}</span>
                    {target && target.id !== e.actorId && (
                      <span className="text-stone-600"> for <span className="font-medium">{target.name}</span></span>
                    )}
                  </div>
                  {e.details && Object.keys(e.details).length > 0 && (
                    <div className="text-xs text-stone-500 mt-0.5">
                      {Object.entries(e.details).map(([k, v]) => `${k}: ${JSON.stringify(v).replace(/"/g, "")}`).join(" · ")}
                    </div>
                  )}
                </div>
                <div className="text-xs text-stone-500 shrink-0">{new Date(e.ts).toLocaleString()}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
