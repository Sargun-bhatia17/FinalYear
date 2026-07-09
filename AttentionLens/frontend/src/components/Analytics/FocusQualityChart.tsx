// src/components/Analytics/FocusQualityChart.tsx
// Area chart — daily focus quality over time with gradient fill.

import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import type { DailyScoreEntry } from "../../types";

interface Props {
  data: DailyScoreEntry[];
}

function formatDate(d: string): string {
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function FocusQualityChart({ data }: Props) {
  return (
    <div className="glass-card" style={{ padding: "1.5rem", animation: "slideUp 0.4s ease 0.15s both" }}>
      <h2 style={{
        fontSize: "0.7rem", fontWeight: 600, color: "var(--text-muted)",
        textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "1.25rem",
        fontFamily: "Outfit, sans-serif",
      }}>
        Focus Quality
      </h2>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="qualityGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00d4aa" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#00d4aa" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={{ fill: "var(--text-muted)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 1]}
            tick={{ fill: "var(--text-muted)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickCount={3}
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
              name === "quality" ? `${(value * 100).toFixed(0)}%` : value,
              name === "quality" ? "Quality" : "Deep Work",
            ]}
            labelFormatter={(d: string) => formatDate(d)}
          />
          <Area
            type="monotone"
            dataKey="quality"
            stroke="#00d4aa"
            strokeWidth={2}
            fill="url(#qualityGradient)"
            dot={{ fill: "#00d4aa", r: 3, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: "#00d4aa", stroke: "var(--bg-base)", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
