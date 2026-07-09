// src/components/Analytics/WeeklyTrendCard.tsx
// Metric card showing weekly trend direction and percent change.

import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { WeeklyTrend } from "../../types";

interface Props {
  data: WeeklyTrend;
}

const DIRECTION_CONFIG = {
  improving: {
    Icon: TrendingUp,
    color: "var(--accent-teal)",
    glow: "var(--glow-teal)",
    label: "Improving",
  },
  declining: {
    Icon: TrendingDown,
    color: "var(--accent-rose)",
    glow: "var(--glow-rose)",
    label: "Declining",
  },
  stable: {
    Icon: Minus,
    color: "var(--text-muted)",
    glow: "none",
    label: "Stable",
  },
} as const;

export function WeeklyTrendCard({ data }: Props) {
  const config = DIRECTION_CONFIG[data.direction];
  const { Icon, color, glow, label } = config;

  return (
    <div className="glass-card" style={{ padding: "1.5rem", animation: "slideUp 0.4s ease 0.25s both" }}>
      <h2 style={{
        fontSize: "0.7rem", fontWeight: 600, color: "var(--text-muted)",
        textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "1.25rem",
        fontFamily: "Outfit, sans-serif",
      }}>
        Weekly Trend
      </h2>

      {/* Primary metric */}
      <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "16px" }}>
        <span style={{
          fontSize: "2.4rem", fontWeight: 700,
          fontFamily: "Outfit, sans-serif",
          color, lineHeight: 1,
          textShadow: glow !== "none" ? `0 0 24px ${glow}` : undefined,
        }}>
          {data.current_avg_minutes.toFixed(0)}
        </span>
        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 400 }}>
          min / day
        </span>
      </div>

      {/* Direction pill */}
      <div style={{
        display: "inline-flex", alignItems: "center", gap: "6px",
        padding: "6px 12px", borderRadius: "20px",
        background: `color-mix(in srgb, ${color} 10%, transparent)`,
        border: `1px solid color-mix(in srgb, ${color} 25%, transparent)`,
      }}>
        <Icon
          size={14}
          style={{
            color,
            filter: glow !== "none" ? `drop-shadow(0 0 4px ${glow})` : undefined,
            animation: data.direction !== "stable" ? "pulseGlow 2s infinite" : undefined,
          }}
        />
        <span style={{ fontSize: "0.72rem", fontWeight: 600, color }}>
          {label}
        </span>
        <span style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>
          {data.percent_change > 0 ? "+" : ""}{data.percent_change.toFixed(1)}%
        </span>
      </div>

      {/* Comparison row */}
      <div style={{
        display: "flex", gap: "24px", marginTop: "16px",
        paddingTop: "12px", borderTop: "1px solid var(--border-subtle)",
      }}>
        <div>
          <p style={{ fontSize: "0.65rem", color: "var(--text-muted)", marginBottom: "2px" }}>This Week</p>
          <p style={{ fontSize: "0.95rem", fontWeight: 600, fontFamily: "Outfit, sans-serif", color: "var(--text-primary)" }}>
            {data.current_avg_minutes.toFixed(1)} min
          </p>
        </div>
        <div>
          <p style={{ fontSize: "0.65rem", color: "var(--text-muted)", marginBottom: "2px" }}>Last Week</p>
          <p style={{ fontSize: "0.95rem", fontWeight: 600, fontFamily: "Outfit, sans-serif", color: "var(--text-secondary)" }}>
            {data.previous_avg_minutes.toFixed(1)} min
          </p>
        </div>
      </div>
    </div>
  );
}
