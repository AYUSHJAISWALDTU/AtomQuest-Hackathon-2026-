"use client";

import { useTransition } from "react";
import { Check } from "lucide-react";
import { PageHeading } from "@/components/ui";
import { PHASES } from "@/lib/constants";
import { setCyclePhase, setCycleYear } from "./actions";

export function CycleClient({ activePhase, activeYear }: { activePhase: string; activeYear: number }) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="max-w-2xl">
      <PageHeading title="Cycle Management" subtitle="Configure the active appraisal cycle phase." />

      <div className="card p-5 mb-4">
        <div className="text-sm font-medium mb-3">Active phase</div>
        <div className="space-y-2">
          {PHASES.map((p) => (
            <button key={p.id} onClick={() => startTransition(() => setCyclePhase(p.id) as any)} disabled={pending}
              className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition
                ${activePhase === p.id ? "border-emerald-700 bg-emerald-50/50" : "border-stone-200 hover:bg-stone-50"}`}>
              <div>
                <div className="font-medium text-sm">{p.label}</div>
                <div className="text-xs text-stone-500">{p.id === "goal_setting" ? "Goal creation, submission & approval" : "Progress update — planned vs. actual"}</div>
              </div>
              {activePhase === p.id && <Check className="w-5 h-5 text-emerald-700" />}
            </button>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <div className="text-sm font-medium mb-3">Cycle year</div>
        <div className="flex gap-2">
          {[2025, 2026, 2027].map((y) => (
            <button key={y} onClick={() => startTransition(() => setCycleYear(y) as any)} disabled={pending}
              className={`px-4 py-2 rounded-lg text-sm ${activeYear === y ? "bg-stone-900 text-white" : "bg-white border border-stone-200"}`}>
              FY{y}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
