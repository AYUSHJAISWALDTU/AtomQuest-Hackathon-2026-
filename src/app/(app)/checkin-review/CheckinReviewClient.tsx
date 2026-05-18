"use client";

import { useState, useTransition, useEffect } from "react";
import type { Goal, GoalSheet, Achievement, CheckIn, User } from "@/lib/db";
import { MessageSquare, AlertCircle, Check } from "lucide-react";
import { PageHeading, StatusBadge } from "@/components/ui";
import { QUARTERS } from "@/lib/constants";
import { computeScore } from "@/lib/score";
import { saveManagerCheckin } from "../checkin/actions";

type Item = {
  sheet: GoalSheet;
  member: User;
  goals: (Goal & { achievements: Achievement[] })[];
  checkIns: CheckIn[];
};

export function CheckinReviewClient({ data }: { data: Item[] }) {
  const [memberId, setMemberId] = useState(data[0]?.member.id);
  const [quarter, setQuarter] = useState("q1");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const item = data.find((d) => d.member.id === memberId)!;

  useEffect(() => {
    const existing = item?.checkIns.find((c) => c.quarter === quarter);
    setComment(existing?.comment || "");
    setSaved(false);
  }, [memberId, quarter, item]);

  const onSave = () => {
    setError("");
    startTransition(async () => {
      const res = await saveManagerCheckin(item.sheet.id, quarter, comment);
      if ((res as any).error) { setError((res as any).error); return; }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  };

  return (
    <div>
      <PageHeading title="Check-in Review" subtitle="Review planned vs. actual and log discussion notes." />

      <div className="flex gap-2 flex-wrap mb-3">
        {data.map((d) => (
          <button key={d.member.id} onClick={() => setMemberId(d.member.id)}
            className={`px-3 py-1.5 rounded-lg text-sm ${memberId === d.member.id ? "bg-emerald-700 text-white" : "bg-white border border-stone-200"}`}>
            {d.member.name}
          </button>
        ))}
      </div>

      <div className="flex gap-2 mb-6">
        {QUARTERS.map((q) => (
          <button key={q.id} onClick={() => setQuarter(q.id)}
            className={`px-3 py-1.5 rounded-lg text-sm ${quarter === q.id ? "bg-stone-900 text-white" : "bg-white border border-stone-200"}`}>
            {q.label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden mb-4">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 border-b border-stone-200">
            <tr>
              <th className="th">Goal</th>
              <th className="th">Planned</th>
              <th className="th">Actual</th>
              <th className="th">Status</th>
              <th className="th">Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {item.goals.map((g) => {
              const a = g.achievements.find((x) => x.quarter === quarter);
              const score = computeScore(g, a);
              return (
                <tr key={g.id}>
                  <td className="td">
                    <div className="text-xs text-stone-500">{g.thrustArea} · {g.weightage}%</div>
                    <div className="font-medium">{g.title}</div>
                  </td>
                  <td className="td text-stone-700">{g.target}</td>
                  <td className="td text-stone-700">{a?.actual || "—"}</td>
                  <td className="td">{a?.status ? <StatusBadge status={a.status} /> : <span className="text-stone-400">—</span>}</td>
                  <td className="td">{score != null ? <span className={`font-medium ${score >= 100 ? "text-emerald-700" : score >= 70 ? "text-amber-700" : "text-rose-700"}`}>{score}%</span> : <span className="text-stone-400">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="card p-5">
        <label className="field-label">Check-in comment</label>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3}
          placeholder="Discussion notes, blockers, next steps..." className="input resize-none" />
        {error && (
          <div className="mt-2 flex items-center gap-2 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}
        <button onClick={onSave} disabled={pending} className="btn-primary mt-3">
          <MessageSquare className="w-4 h-4" /> {pending ? "Saving..." : "Save check-in"}
          {saved && <Check className="w-4 h-4 text-emerald-200" />}
        </button>
      </div>
    </div>
  );
}
