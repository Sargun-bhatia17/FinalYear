// src/components/Analytics/ContextSwitchBar.tsx
// Stacked bar chart — daily context switches (total vs high-cost).

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import type { ContextSwitchEntry } from "../../types";

interface Props {
  data: ContextSwitchEntry[];
}

function formatDate(d: string): string {
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function ContextSwitchBar({ data }: Props) {
  // Compute "low_cost" = total - high_cost for stacked display
  const mapped = data.map((d) => ({
    ...d,
    low_cost: d.total - d.high_cost,
  }));

  return (
    <div className="glass-card" style={{ padding: "1.5rem", animation: "slideUp 0.4s ease 0.2s both" }}>
      <h2 style={{
        fontSize: "0.7rem", fontWeight: 600, color: "var(--text-muted)",
        textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "1.25rem",
        fontFamily: "Outfit, sans-serif",
      }}>
        Context Switches
      </h2>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={mapped} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={{ fill: "var(--text-muted)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "var(--text-muted)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border-default)",
              borderRadius: "10px",
              fontSize: "0.75rem",
              color: "var(--text-primary)",
            }}
            formatter={(value: number, name: string) => [
              value,
              name === "high_cost" ? "High-Cost" : "Low-Cost",
            ]}
            labelFormatter={(d: string) => formatDate(d)}
          />
          <Legend
            verticalAlign="top"
            align="right"
            iconType="circle"
            iconSize={8}
            formatter={(value: string) => (
              <span style={{ color: "var(--text-muted)", fontSize: "0.65rem" }}>
                {value === "high_cost" ? "High-Cost" : "Low-Cost"}
              </span>
            )}
            wrapperStyle={{ paddingBottom: 8 }}
          />
          <Bar dataKey="low_cost" stackId="ctx" fill="var(--text-muted)" radius={[0, 0, 0, 0]} maxBarSize={24} fillOpacity={0.5} />
          <Bar dataKey="high_cost" stackId="ctx" fill="var(--accent-rose)" radius={[4, 4, 0, 0]} maxBarSize={24} fillOpacity={0.85} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
