"use client";

import { useState, useTransition } from "react";
import type { Goal, Achievement } from "@/lib/db";
import { QUARTERS, STATUS_OPTIONS } from "@/lib/constants";
import { PageHeading } from "@/components/ui";
import { computeScore } from "@/lib/score";
import { upsertAchievement } from "./actions";

export function CheckinClient({ goals, achievements, cyclePhase }: { goals: Goal[]; achievements: Achievement[]; cyclePhase: string }) {
  const initialQ = cyclePhase.startsWith("q") ? cyclePhase : "q1";
  const [quarter, setQuarter] = useState(initialQ);
  const [achs, setAchs] = useState(achievements);
  const [pending, startTransition] = useTransition();
  const [savedFor, setSavedFor] = useState<string>("");

  const getAch = (goalId: string) => achs.find((a) => a.goalId === goalId && a.quarter === quarter);

  const update = (goal: Goal, field: "actual" | "status", value: string) => {
    const existing = getAch(goal.id);
    const draft: Achievement = existing
      ? { ...existing, [field]: value, updatedAt: new Date() }
      : ({ id: "draft-" + goal.id + quarter, goalId: goal.id, quarter: quarter as any, actual: field === "actual" ? value : "", status: field === "status" ? (value as any) : "Not Started", updatedAt: new Date() } as Achievement);
    setAchs((prev) => existing ? prev.map((a) => a.id === existing.id ? draft : a) : [...prev, draft]);

    startTransition(async () => {
      const res = await upsertAchievement(goal.id, quarter, draft.actual || "", draft.status || "Not Started");
      if ((res as any).ok) {
        setSavedFor(goal.id + quarter);
        setTimeout(() => setSavedFor(""), 1500);
      }
    });
  };

  return (
    <div>
      <PageHeading title="Quarterly Check-in" subtitle="Log your actual achievement against the planned target. Changes save automatically." />

      <div className="flex gap-2 mb-6 flex-wrap">
        {QUARTERS.map((q) => (
          <button key={q.id} onClick={() => setQuarter(q.id)}
            className={`px-4 py-2 rounded-lg text-sm transition ${quarter === q.id ? "bg-emerald-700 text-white" : "bg-white border border-stone-200 hover:bg-stone-50"}`}>
            {q.label} <span className="opacity-60 text-xs ml-1">{q.window}</span>
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 border-b border-stone-200">
            <tr>
              <th className="th">Goal</th>
              <th className="th w-32">Planned target</th>
              <th className="th w-36">Actual</th>
              <th className="th w-40">Status</th>
              <th className="th w-20">Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {goals.map((g) => {
              const a = getAch(g.id);
              const score = computeScore(g, a);
              const saved = savedFor === g.id + quarter;
              return (
                <tr key={g.id}>
                  <td className="td">
                    <div className="text-xs text-stone-500">{g.thrustArea} · {g.weightage}%</div>
                    <div className="font-medium">{g.title}</div>
                  </td>
                  <td className="td text-stone-700">{g.target}</td>
                  <td className="td">
                    <input type={g.uomType === "timeline" ? "date" : "text"} defaultValue={a?.actual || ""}
                      onBlur={(e) => update(g, "actual", e.target.value)}
                      placeholder="—"
                      className="w-full px-2 py-1.5 border border-stone-200 rounded text-sm" />
                  </td>
                  <td className="td">
                    <select value={a?.status || "Not Started"} onChange={(e) => update(g, "status", e.target.value)}
                      className="w-full px-2 py-1.5 border border-stone-200 rounded text-sm bg-white">
                      {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="td">
                    {score != null ? (
                      <span className={`text-sm font-medium ${score >= 100 ? "text-emerald-700" : score >= 70 ? "text-amber-700" : "text-rose-700"}`}>{score}%</span>
                    ) : <span className="text-stone-400">—</span>}
                    {saved && <span className="ml-1 text-[10px] text-emerald-600">✓</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pending && <div className="text-xs text-stone-500 mt-2">Saving...</div>}
    </div>
  );
}
