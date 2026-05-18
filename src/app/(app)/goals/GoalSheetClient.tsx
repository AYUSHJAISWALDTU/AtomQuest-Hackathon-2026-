"use client";

import { useState, useTransition } from "react";
import { Plus, Send, Edit2, Trash2, AlertTriangle, X, Target, Share2 } from "lucide-react";
import type { Goal, GoalSheet } from "@/lib/db";
import { THRUST_AREAS, UOM_TYPES, MAX_GOALS, MIN_WEIGHT, TOTAL_WEIGHT } from "@/lib/constants";
import { PageHeading, StatusBadge, Field, EmptyState } from "@/components/ui";
import { createGoal, updateGoal, deleteGoal, submitSheet } from "./actions";

type FormGoal = Partial<Goal> & { _new?: boolean };

export function GoalSheetClient({ sheet, initialGoals, cycleYear }: { sheet: GoalSheet; initialGoals: Goal[]; cycleYear: number }) {
  const [goals] = useState(initialGoals);
  const [editing, setEditing] = useState<FormGoal | null>(null);
  const [error, setError] = useState<string>("");
  const [pending, startTransition] = useTransition();

  const locked = sheet.status === "approved" || sheet.status === "submitted";
  const totalWeight = goals.reduce((s, g) => s + g.weightage, 0);

  const onAdd = () => {
    if (goals.length >= MAX_GOALS) { setError(`Maximum ${MAX_GOALS} goals`); return; }
    setEditing({ thrustArea: THRUST_AREAS[0], title: "", description: "", uomType: "min", target: "", weightage: 0, _new: true });
  };

  const onSave = (g: FormGoal) => {
    setError("");
    const fd = new FormData();
    fd.set("thrustArea", g.thrustArea!);
    fd.set("title", g.title!);
    fd.set("description", g.description || "");
    fd.set("uomType", g.uomType!);
    fd.set("target", g.target!);
    fd.set("weightage", String(g.weightage));

    startTransition(async () => {
      const res = g._new ? await createGoal(fd) : await updateGoal(g.id!, fd);
      if ((res as any).error) { setError((res as any).error); return; }
      setEditing(null);
    });
  };

  const onDelete = (id: string) => {
    setError("");
    startTransition(async () => {
      const res = await deleteGoal(id);
      if ((res as any).error) setError((res as any).error);
    });
  };

  const onSubmit = () => {
    setError("");
    startTransition(async () => {
      const res = await submitSheet();
      if ((res as any).error) setError((res as any).error);
    });
  };

  return (
    <div>
      <PageHeading title="My Goal Sheet" subtitle={`FY${cycleYear} · ${goals.length}/${MAX_GOALS} goals · Total weightage ${totalWeight}%`}>
        <StatusBadge status={sheet.status} />
        {!locked && (
          <>
            <button onClick={onAdd} disabled={goals.length >= MAX_GOALS} className="btn-secondary">
              <Plus className="w-4 h-4" /> Add goal
            </button>
            <button onClick={onSubmit} disabled={totalWeight !== TOTAL_WEIGHT || goals.length === 0 || pending} className="btn-primary">
              <Send className="w-4 h-4" /> {pending ? "Submitting..." : "Submit for approval"}
            </button>
          </>
        )}
      </PageHeading>

      {error && (
        <div className="mb-4 flex items-center gap-2 text-sm text-rose-700 bg-rose-50 ring-1 ring-rose-200 px-3 py-2 rounded-lg">
          <AlertTriangle className="w-4 h-4" /> {error}
        </div>
      )}

      <div className="card p-4 mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Weightage allocation</span>
          <span className={`text-sm font-medium ${totalWeight === TOTAL_WEIGHT ? "text-emerald-700" : "text-amber-700"}`}>{totalWeight}% / {TOTAL_WEIGHT}%</span>
        </div>
        <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
          <div className={`h-full transition-all ${totalWeight === TOTAL_WEIGHT ? "bg-emerald-600" : totalWeight > TOTAL_WEIGHT ? "bg-rose-500" : "bg-amber-500"}`}
            style={{ width: `${Math.min(100, totalWeight)}%` }} />
        </div>
        {totalWeight !== TOTAL_WEIGHT && <p className="text-xs text-stone-500 mt-2">Total weightage must equal {TOTAL_WEIGHT}% before submission. Min {MIN_WEIGHT}% per goal.</p>}
      </div>

      {sheet.status === "returned" && sheet.managerComment && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 mb-4 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <div className="font-medium text-rose-900">Returned for rework</div>
            <div className="text-sm text-rose-800 mt-1">{sheet.managerComment}</div>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        {goals.length === 0 ? (
          <EmptyState icon={Target} title="No goals added yet" description="Click 'Add goal' to begin." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-stone-200">
              <tr>
                <th className="th">Thrust area · Goal</th>
                <th className="th">UoM</th>
                <th className="th">Target</th>
                <th className="th w-20">Weight</th>
                {!locked && <th className="th w-20"></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {goals.map((g) => (
                <tr key={g.id}>
                  <td className="td">
                    <div className="text-xs text-stone-500">{g.thrustArea}</div>
                    <div className="font-medium">{g.title}</div>
                    {g.isShared && <div className="text-[11px] text-sky-700 mt-0.5 flex items-center gap-1"><Share2 className="w-3 h-3" />Shared KPI</div>}
                  </td>
                  <td className="td text-stone-600">{UOM_TYPES.find((u) => u.id === g.uomType)?.label.split(" — ")[0]}</td>
                  <td className="td text-stone-700">{g.target}</td>
                  <td className="td font-medium">{g.weightage}%</td>
                  {!locked && (
                    <td className="td">
                      <div className="flex gap-1">
                        <button onClick={() => setEditing(g)} disabled={g.isShared} className="p-1.5 hover:bg-stone-100 rounded disabled:opacity-30">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => onDelete(g.id)} disabled={g.isShared || pending} className="p-1.5 hover:bg-rose-50 text-rose-600 rounded disabled:opacity-30">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && <GoalEditor goal={editing} onSave={onSave} onClose={() => setEditing(null)} pending={pending} />}
    </div>
  );
}

function GoalEditor({ goal, onSave, onClose, pending }: { goal: FormGoal; onSave: (g: FormGoal) => void; onClose: () => void; pending: boolean }) {
  const [g, setG] = useState(goal);
  const update = (k: string, v: any) => setG((p) => ({ ...p, [k]: v }));

  return (
    <div className="fixed inset-0 z-40 bg-stone-900/40 grid place-items-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
          <h3 className="text-xl">{g._new ? "New goal" : "Edit goal"}</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-stone-100 rounded"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-6 space-y-4">
          <Field label="Thrust area">
            <select value={g.thrustArea} onChange={(e) => update("thrustArea", e.target.value)} className="input">
              {THRUST_AREAS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Goal title">
            <input value={g.title || ""} onChange={(e) => update("title", e.target.value)}
              placeholder="e.g., Achieve 105% of revenue target" className="input" />
          </Field>
          <Field label="Description (optional)">
            <textarea value={g.description || ""} onChange={(e) => update("description", e.target.value)} rows={2} className="input resize-none" />
          </Field>
          <Field label="Unit of Measurement">
            <div className="space-y-1.5">
              {UOM_TYPES.map((u) => (
                <label key={u.id} className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer
                  ${g.uomType === u.id ? "border-emerald-700 bg-emerald-50/50" : "border-stone-200 hover:bg-stone-50"}`}>
                  <input type="radio" name="uom" checked={g.uomType === u.id} onChange={() => update("uomType", u.id)} className="mt-0.5 accent-emerald-700" />
                  <div className="flex-1">
                    <div className="text-sm font-medium">{u.label}</div>
                    <div className="text-xs text-stone-500">{u.hint}</div>
                  </div>
                </label>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={g.uomType === "timeline" ? "Target date" : "Target value"}>
              <input type={g.uomType === "timeline" ? "date" : "text"} value={g.target || ""}
                onChange={(e) => update("target", e.target.value)}
                placeholder={g.uomType === "zero" ? "0" : "e.g., 5000000"} className="input" />
            </Field>
            <Field label={`Weightage % (min ${MIN_WEIGHT})`}>
              <input type="number" min={MIN_WEIGHT} max="100" value={g.weightage || ""}
                onChange={(e) => update("weightage", Number(e.target.value))} className="input" />
            </Field>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-stone-200 flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-2 text-sm hover:bg-stone-100 rounded-lg">Cancel</button>
          <button onClick={() => onSave(g)} disabled={pending} className="btn-primary">{pending ? "Saving..." : "Save goal"}</button>
        </div>
      </div>
    </div>
  );
}
