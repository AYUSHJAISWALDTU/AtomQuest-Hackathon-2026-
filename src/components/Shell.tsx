"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Target, BarChart3, ClipboardList, CheckCircle2, Users, UserCheck, MessageSquare, Share2,
  Calendar, TrendingUp, Download, History, Lock, ChevronDown, LogOut,
} from "lucide-react";
import { logout } from "@/app/login/actions";

const NAV: Record<string, { href: string; label: string; icon: any }[]> = {
  employee: [
    { href: "/dashboard", label: "My Dashboard", icon: BarChart3 },
    { href: "/goals", label: "My Goal Sheet", icon: ClipboardList },
    { href: "/checkin", label: "Quarterly Check-in", icon: CheckCircle2 },
  ],
  manager: [
    { href: "/team", label: "Team Dashboard", icon: Users },
    { href: "/approvals", label: "Approval Queue", icon: UserCheck },
    { href: "/checkin-review", label: "Check-in Review", icon: MessageSquare },
    { href: "/share", label: "Share KPI", icon: Share2 },
  ],
  admin: [
    { href: "/admin/cycle", label: "Cycle Management", icon: Calendar },
    { href: "/admin/completion", label: "Completion Dashboard", icon: TrendingUp },
    { href: "/admin/reports", label: "Reports & Export", icon: Download },
    { href: "/admin/audit", label: "Audit Trail", icon: History },
    { href: "/admin/unlock", label: "Unlock Goals", icon: Lock },
  ],
};

export function Shell({
  user, cyclePhase, cycleYear, children,
}: {
  user: { name: string; email: string; role: string; department: string; initials: string };
  cyclePhase: string;
  cycleYear: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const items = NAV[user.role] || [];
  const phaseLabel: Record<string, string> = {
    goal_setting: "Goal Setting", q1: "Q1 Check-in", q2: "Q2 Check-in", q3: "Q3 Check-in", q4: "Q4 / Annual",
  };
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white sticky top-0 z-30">
        <div className="px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white grid place-items-center">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-lg leading-tight">AtomQuest</div>
              <div className="text-xs text-stone-500 -mt-0.5">Goal Setting & Tracking</div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100 text-xs text-stone-700">
            <Calendar className="w-3.5 h-3.5" />
            <span>Cycle FY{cycleYear}</span>
            <span className="text-stone-400">·</span>
            <span className="font-medium text-emerald-700">{phaseLabel[cyclePhase]}</span>
            <span className="text-stone-400">window open</span>
          </div>

          <div className="relative">
            <button onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 transition">
              <div className="w-7 h-7 rounded-full bg-stone-900 text-white text-xs grid place-items-center font-medium">{user.initials}</div>
              <div className="text-left hidden sm:block">
                <div className="text-sm font-medium leading-tight">{user.name}</div>
                <div className="text-[11px] text-stone-500 capitalize leading-tight">{user.role} · {user.department}</div>
              </div>
              <ChevronDown className="w-4 h-4 text-stone-400" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-56 bg-white border border-stone-200 rounded-xl shadow-xl z-50 p-1.5">
                  <div className="px-3 py-2 text-xs text-stone-500">{user.email}</div>
                  <form action={logout}>
                    <button type="submit" className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-stone-50 text-sm text-left">
                      <LogOut className="w-4 h-4" /> Sign out
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="flex">
        <aside className="w-60 shrink-0 border-r border-stone-200 bg-white min-h-[calc(100vh-65px)] p-3">
          <nav className="space-y-0.5">
            {items.map((it) => {
              const I = it.icon;
              const active = pathname === it.href || (it.href !== "/dashboard" && pathname.startsWith(it.href));
              return (
                <Link key={it.href} href={it.href}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition
                    ${active ? "bg-emerald-700 text-white" : "text-stone-700 hover:bg-stone-100"}`}>
                  <I className="w-4 h-4" />
                  {it.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="flex-1 p-6 md:p-8 max-w-[1400px]">{children}</main>
      </div>
    </div>
  );
}
