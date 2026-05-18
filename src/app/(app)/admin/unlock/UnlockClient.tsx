"use client";

import { useState, useTransition } from "react";
import { Lock } from "lucide-react";
import type { GoalSheet, User } from "@/lib/db";
import { unlockSheet } from "../cycle/actions";

type Row = { sheet: GoalSheet; user: User; goalCount: number };

export function UnlockClient({ rows }: { rows: Row[] }) {
  const [list, setList] = useState(rows);
  const [pending, startTransition] = useTransition();

  const onUnlock = (sheetId: string) => {
    startTransition(async () => {
      const res = await unlockSheet(sheetId);
      if ((res as any).ok) setList((prev) => prev.filter((r) => r.sheet.id !== sheetId));
    });
  };

  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-stone-50 border-b border-stone-200">
          <tr>
            <th className="th">Employee</th>
            <th className="th">Approved</th>
            <th className="th">Goals</th>
            <th className="th"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-200">
          {list.map((r) => (
            <tr key={r.sheet.id}>
              <td className="td">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-stone-900 text-white text-xs grid place-items-center font-medium">{r.user.initials}</div>
                  <div className="font-medium">{r.user.name}</div>
                </div>
              </td>
              <td className="td text-stone-600 text-xs">{r.sheet.approvedAt ? new Date(r.sheet.approvedAt).toLocaleDateString() : "—"}</td>
              <td className="td">{r.goalCount}</td>
              <td className="td text-right">
                <button onClick={() => onUnlock(r.sheet.id)} disabled={pending}
                  className="px-3 py-1.5 text-sm border border-stone-200 rounded-lg hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 flex items-center gap-1.5 ml-auto disabled:opacity-40">
                  <Lock className="w-3.5 h-3.5" /> Unlock
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
