import { redirect } from "next/navigation";
import { Download, ClipboardList } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { PageHeading } from "@/components/ui";

export default async function ReportsPage() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");

  return (
    <div className="max-w-2xl">
      <PageHeading title="Reports & Export" subtitle="Download cycle data for offline analysis." />

      <div className="grid md:grid-cols-2 gap-4">
        <a href="/api/reports/achievement" className="card p-5 hover:border-emerald-700 transition group block">
          <Download className="w-8 h-8 text-emerald-700 mb-3" />
          <div className="font-medium">Achievement Report</div>
          <div className="text-sm text-stone-600 mt-1">Planned target vs. actual for all employees across all quarters.</div>
          <div className="text-xs text-emerald-700 mt-3 group-hover:underline">Export CSV →</div>
        </a>

        <a href="/api/reports/completion" className="card p-5 hover:border-emerald-700 transition group block">
          <ClipboardList className="w-8 h-8 text-emerald-700 mb-3" />
          <div className="font-medium">Completion Report</div>
          <div className="text-sm text-stone-600 mt-1">Submission and check-in completion status per employee.</div>
          <div className="text-xs text-emerald-700 mt-3 group-hover:underline">Export CSV →</div>
        </a>
      </div>
    </div>
  );
}
