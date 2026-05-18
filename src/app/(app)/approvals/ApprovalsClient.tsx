"use client";

import { useState, useTransition } from "react";
import { Check, RotateCcw, X, AlertCircle } from "lucide-react";
import type { Goal, GoalSheet, User } from "@/lib/db";
import { PageHeading } from "@/components/ui";
import { TOTAL_WEIGHT } from "@/lib/constants";
import { approveSheet, returnSheet, inlineEditGoal } from "../goals/actions";

type Item = { sheet: GoalSheet; member: User; goals: Goal[] };

export function ApprovalsClient({ initialSheets }: { initialSheets: Item[] }) {
  const [sheets, setSheets] = useState(initialSheets);
  const [openId, setOpenId] = useState(initialSheets[0]?.sheet.id);
  const [showReturn, setShowReturn] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const item = sheets.find((s) => s.sheet.id === openId);
  if (!item) return <div className="text-stone-500">No pending sheets.</div>;

  const totalWeight = item.goals.reduce((s, g) => s + g.weightage, 0);

  const onApprove = () => {
    setError("");
    startTransition(async () => {
      const res = await approveSheet(item.sheet.id);
      if ((res as any).error) { setError((res as any).error); return; }
      const remaining = sheets.filter((s) => s.sheet.id !== item.sheet.id);
      setSheets(remaining);
      setOpenId(remaining[0]?.sheet.id);
    });
  };

  const onReturn = () => {
    setError("");
    startTransition(async () => {
      const res = await returnSheet(item.sheet.id, returnReason);
      if ((res as any).error) { setError((res as any).error); return; }
      setShowReturn(false);
      setReturnReason("");
      const remaining = sheets.filter((s) => s.sheet.id !== item.sheet.id);
      setSheets(remaining);
      setOpenId(remaining[0]?.sheet.id);
    });
  };

  const onInlineEdit = (goalId: string, field: "target" | "weightage", value: string) => {
    const goal = item.goals.find((g) => g.id === goalId)!;
    const target = field === "target" ? value : goal.target;
    const weightage = field === "weightage" ? Number(value) : goal.weightage;
    setSheets((prev) => prev.map((it) => it.sheet.id !== item.sheet.id ? it : { ...it, goals: it.goals.map((g) => g.id === goalId ? { ...g, target, weightage } : g) }));
    startTransition(async () => {
      await inlineEditGoal(goalId, target, weightage);
    });
  };

  return (
    <div>
      <PageHeading title="Approval Queue" subtitle={`${sheets.length} goal sheet${sheets.length !== 1 ? "s" : ""} awaiting review`} />

      {error && (
        <div className="mb-4 flex items-center gap-2 text-sm text-rose-700 bg-rose-50 ring-1 ring-rose-200 px-3 py-2 rounded-lg">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      <div className="grid grid-cols-[240px_1fr] gap-4">
        <div className="card p-2 h-fit">
          {sheets.map((s) => (
            <button key={s.sheet.id} onClick={() => setOpenId(s.sheet.id)}
              className={`w-full flex items-center gap-2.5 p-2 rounded-lg text-left ${openId === s.sheet.id ? "bg-emerald-50" : "hover:bg-stone-50"}`}>
              <div className="w-8 h-8 rounded-full bg-stone-900 text-white text-xs grid place-items-center font-medium shrink-0">{s.member.initials}</div>
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{s.member.name}</div>
                <div className="text-xs text-stone-500">{s.goals.length} goals · {s.goals.reduce((sum, g) => sum + g.weightage, 0)}%</div>
              </div>
            </button>
          ))}
        </div>

        <div className="card">
          <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
            <div>
              <div className="font-medium">{item.member.name}&apos;s goal sheet</div>
              <div className="text-xs text-stone-500">Submitted {item.sheet.submittedAt ? new Date(item.sheet.submittedAt).toLocaleDateString() : "—"}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowReturn(true)} className="btn-secondary"><RotateCcw className="w-3.5 h-3.5" /> Return</button>
              <button onClick={onApprove} disabled={pending} className="btn-primary"><Check className="w-3.5 h-3.5" /> {pending ? "..." : "Approve & lock"}</button>
            </div>
          </div>

          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-stone-200">
              <tr>
                <th className="th">Goal</th>
                <th className="th w-32">Target</th>
                <th className="th w-28">Weight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {item.goals.map((g) => (
                <tr key={g.id}>
                  <td className="td">
                    <div className="text-xs text-stone-500">{g.thrustArea}</div>
                    <div className="font-medium">{g.title}</div>
                    {g.description && <div className="text-xs text-stone-500 mt-0.5">{g.description}</div>}
                  </td>
                  <td className="td">
                    <input defaultValue={g.target} onBlur={(e) => onInlineEdit(g.id, "target", e.target.value)}
                      className="w-full px-2 py-1 border border-stone-200 rounded text-sm" />
                  </td>
                  <td className="td">
                    <input type="number" defaultValue={g.weightage} onBlur={(e) => onInlineEdit(g.id, "weightage", e.target.value)}
                      className="w-full px-2 py-1 border border-stone-200 rounded text-sm" />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-stone-200 bg-stone-50">
              <tr>
                <td className="td text-right text-stone-600 text-xs uppercase tracking-wider" colSpan={2}>Total weightage</td>
                <td className={`td font-medium ${totalWeight === TOTAL_WEIGHT ? "text-emerald-700" : "text-amber-700"}`}>{totalWeight}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {showReturn && (
        <div className="fixed inset-0 z-40 bg-stone-900/40 grid place-items-center p-4" onClick={() => setShowReturn(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xl">Return for rework</h3>
              <button onClick={() => setShowReturn(false)} className="p-1.5 hover:bg-stone-100 rounded"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-sm text-stone-600 mb-3">The employee will see your comment and can resubmit.</p>
            <textarea value={returnReason} onChange={(e) => setReturnReason(e.target.value)} rows={4}
              placeholder="e.g., Please add a quantifiable target for goal 2..."
              className="input resize-none" />
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowReturn(false)} className="px-3 py-2 text-sm hover:bg-stone-100 rounded-lg">Cancel</button>
              <button onClick={onReturn} disabled={pending} className="btn-danger">Send back</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
