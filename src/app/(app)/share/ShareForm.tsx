"use client";

import { useState, useTransition } from "react";
import { Share2, AlertCircle, CheckCircle2 } from "lucide-react";
import type { User } from "@/lib/db";
import { THRUST_AREAS, UOM_TYPES } from "@/lib/constants";
import { PageHeading, Field } from "@/components/ui";
import { pushSharedGoal } from "./actions";

type TeamMember = User & { status: string };

export function ShareForm({ team }: { team: TeamMember[] }) {
  const [form, setForm] = useState({ thrustArea: THRUST_AREAS[0], title: "", target: "", uomType: "min" as const, weightage: 20, recipients: [] as string[] });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, startTransition] = useTransition();

  const toggle = (id: string) =>
    setForm((f) => ({ ...f, recipients: f.recipients.includes(id) ? f.recipients.filter((x) => x !== id) : [...f.recipients, id] }));

  const onSubmit = () => {
    setError(""); setSuccess("");
    if (!form.title.trim() || !form.target || form.recipients.length === 0) {
      setError("Fill all fields and select at least one recipient"); return;
    }
    startTransition(async () => {
      const res = await pushSharedGoal(form);
      if ((res as any).error) { setError((res as any).error); return; }
      setSuccess(`KPI pushed to ${(res as any).pushed} employee(s)${(res as any).skipped ? `, ${(res as any).skipped} skipped (locked or weight overflow)` : ""}`);
      setForm({ thrustArea: THRUST_AREAS[0], title: "", target: "", uomType: "min", weightage: 20, recipients: [] });
    });
  };

  return (
    <div className="max-w-2xl">
      <PageHeading title="Share Departmental KPI" subtitle="Push a shared goal to multiple team members. Recipients can only adjust weightage." />

      <div className="card p-5 space-y-4">
        <Field label="Thrust area">
          <select value={form.thrustArea} onChange={(e) => setForm({ ...form, thrustArea: e.target.value })} className="input">
            {THRUST_AREAS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Goal title">
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Department NPS ≥ 60" className="input" />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="UoM">
            <select value={form.uomType} onChange={(e) => setForm({ ...form, uomType: e.target.value as any })} className="input">
              {UOM_TYPES.map((u) => <option key={u.id} value={u.id}>{u.label.split(" — ")[0]}</option>)}
            </select>
          </Field>
          <Field label="Target">
            <input value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} className="input" />
          </Field>
          <Field label="Default weight %">
            <input type="number" value={form.weightage} onChange={(e) => setForm({ ...form, weightage: Number(e.target.value) })} className="input" />
          </Field>
        </div>
        <Field label="Recipients">
          <div className="space-y-1.5">
            {team.map((m) => (
              <label key={m.id} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-stone-50 cursor-pointer">
                <input type="checkbox" checked={form.recipients.includes(m.id)} onChange={() => toggle(m.id)} className="accent-emerald-700" />
                <div className="w-7 h-7 rounded-full bg-stone-900 text-white text-xs grid place-items-center font-medium">{m.initials}</div>
                <span className="text-sm">{m.name}</span>
                {m.status === "approved" && <span className="text-xs text-stone-500 ml-auto">Goals locked — admin must unlock</span>}
              </label>
            ))}
          </div>
        </Field>

        {error && <div className="flex items-center gap-2 text-sm text-rose-700"><AlertCircle className="w-4 h-4" /> {error}</div>}
        {success && <div className="flex items-center gap-2 text-sm text-emerald-700"><CheckCircle2 className="w-4 h-4" /> {success}</div>}

        <button onClick={onSubmit} disabled={pending} className="btn-primary">
          <Share2 className="w-4 h-4" /> {pending ? "Pushing..." : "Push KPI"}
        </button>
      </div>
    </div>
  );
}
