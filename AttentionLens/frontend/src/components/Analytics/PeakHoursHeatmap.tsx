// src/components/Analytics/PeakHoursHeatmap.tsx
// Bar chart colored by quality score — hour vs attention quality.

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import type { PeakHourEntry } from "../../types";

function qualityColor(q: number): string {
  if (q >= 0.7) return "#00d4aa";
  if (q >= 0.4) return "#ffbf00";
  return "#ff4d6d";
}

function formatHour(h: number): string {
  if (h === 0) return "12a";
  if (h < 12) return `${h}a`;
  if (h === 12) return "12p";
  return `${h - 12}p`;
}

interface Props {
  data: PeakHourEntry[];
}

export function PeakHoursHeatmap({ data }: Props) {
  // Fill missing hours with zero quality
  const filled: PeakHourEntry[] = Array.from({ length: 24 }, (_, i) => {
    const found = data.find((d) => d.hour === i);
    return found ?? { hour: i, quality: 0, deep_work_count: 0 };
  });

  return (
    <div className="glass-card" style={{ padding: "1.5rem", animation: "slideUp 0.4s ease 0.1s both" }}>
      <h2 style={{
        fontSize: "0.7rem", fontWeight: 600, color: "var(--text-muted)",
        textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "1.25rem",
        fontFamily: "Outfit, sans-serif",
      }}>
        Peak Hours
      </h2>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={filled} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <XAxis
            dataKey="hour"
            tickFormatter={formatHour}
            tick={{ fill: "var(--text-muted)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            interval={2}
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
              name === "quality" ? "Quality" : "Deep Work Sessions",
            ]}
            labelFormatter={(h: number) => formatHour(h)}
          />
          <Bar dataKey="quality" radius={[4, 4, 0, 0]} maxBarSize={18}>
            {filled.map((entry, idx) => (
              <Cell key={idx} fill={qualityColor(entry.quality)} fillOpacity={0.85} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
