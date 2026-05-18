"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  type TooltipProps,
} from "recharts";

interface CompletionChartProps {
  data: Array<{
    name: string;
    pct: number;
    filed: number;
    total: number;
    window: string;
  }>;
}

export default function CompletionChart({ data }: CompletionChartProps) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barSize={40} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: "#f5f5f4" }}
            content={({ active, payload }: TooltipProps<number, string>) => {
              if (!active || !payload?.length) return null;
              const item = payload[0].payload as CompletionChartProps["data"][number];
              return (
                <div className="rounded-md border border-stone-200 bg-white px-3 py-2 text-xs shadow-sm">
                  <div className="font-medium text-stone-900">{item.name} · {item.window}</div>
                  <div className="text-stone-600 mt-1">{item.filed}/{item.total} employees · {item.pct}%</div>
                </div>
              );
            }}
          />
          <Bar dataKey="pct" fill="#059669" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
