"use client";

import { useFormState, useFormStatus } from "react-dom";
import { login } from "./actions";
import { Target, AlertCircle, LogIn } from "lucide-react";

const DEMO = [
  { role: "Employee", email: "alex@atom.co" },
  { role: "Manager", email: "sarah@atom.co" },
  { role: "Admin", email: "priya@atom.co" },
];

function SubmitBtn() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary w-full justify-center">
      <LogIn className="w-4 h-4" /> {pending ? "Signing in..." : "Sign in"}
    </button>
  );
}

export default function LoginPage() {
  const [state, formAction] = useFormState(login, { error: "" } as any);

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 justify-center mb-8">
          <div className="w-10 h-10 rounded-lg bg-emerald-700 text-white grid place-items-center">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display text-xl">AtomQuest</div>
            <div className="text-xs text-stone-500 -mt-0.5">Goal Setting & Tracking</div>
          </div>
        </div>

        <div className="card p-6">
          <h1 className="text-2xl mb-1">Sign in</h1>
          <p className="text-sm text-stone-600 mb-5">Use one of the demo accounts below.</p>

          <form action={formAction} className="space-y-3">
            <div>
              <label className="field-label">Email</label>
              <input name="email" type="email" required defaultValue="alex@atom.co" className="input" />
            </div>
            <div>
              <label className="field-label">Password</label>
              <input name="password" type="password" required defaultValue="password" className="input" />
            </div>
            {state?.error && (
              <div className="flex items-center gap-2 text-sm text-rose-700 bg-rose-50 ring-1 ring-rose-200 px-3 py-2 rounded-lg">
                <AlertCircle className="w-4 h-4" /> {state.error}
              </div>
            )}
            <SubmitBtn />
          </form>
        </div>

        <div className="mt-6 card p-4">
          <div className="text-xs font-medium text-stone-500 uppercase tracking-wider mb-2">Demo accounts (password: <code className="text-stone-700">password</code>)</div>
          <div className="space-y-1">
            {DEMO.map((d) => (
              <div key={d.email} className="flex justify-between items-center text-sm">
                <span className="text-stone-700">{d.role}</span>
                <code className="text-emerald-700">{d.email}</code>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
