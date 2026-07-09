// src/components/StateTag/StateTag.tsx
// Coloured badge for the current attention state — dark theme.
import React from "react";
import type { StateTagProps } from "../../types";

const STATE_CONFIG: Record<string, { bg: string; color: string; border: string; shadow: string }> = {
  Deep_Work: {
    bg: "rgba(0, 212, 170, 0.1)",
    color: "#00d4aa",
    border: "rgba(0, 212, 170, 0.25)",
    shadow: "0 0 12px rgba(0, 212, 170, 0.2)",
  },
  Pondering: {
    bg: "rgba(96, 165, 250, 0.1)",
    color: "#60a5fa",
    border: "rgba(96, 165, 250, 0.25)",
    shadow: "0 0 12px rgba(96, 165, 250, 0.2)",
  },
  Passive_Leisure: {
    bg: "rgba(255, 191, 0, 0.1)",
    color: "#ffbf00",
    border: "rgba(255, 191, 0, 0.25)",
    shadow: "0 0 12px rgba(255, 191, 0, 0.2)",
  },
  Active_Meeting: {
    bg: "rgba(167, 139, 250, 0.1)",
    color: "#a78bfa",
    border: "rgba(167, 139, 250, 0.25)",
    shadow: "0 0 12px rgba(167, 139, 250, 0.2)",
  },
  Idle_Away: {
    bg: "rgba(90, 90, 114, 0.15)",
    color: "#8888a0",
    border: "rgba(90, 90, 114, 0.25)",
    shadow: "none",
  },
  Unknown: {
    bg: "rgba(90, 90, 114, 0.1)",
    color: "#6a6a82",
    border: "rgba(90, 90, 114, 0.2)",
    shadow: "none",
  },
};

const STATE_LABELS: Record<string, string> = {
  Deep_Work:       "Deep Work",
  Pondering:       "Pondering",
  Passive_Leisure: "Passive Leisure",
  Active_Meeting:  "Active Meeting",
  Idle_Away:       "Idle / Away",
  Unknown:         "Unknown",
};

export const StateTag: React.FC<StateTagProps> = ({ state }) => {
  const cfg   = STATE_CONFIG[state] ?? STATE_CONFIG["Unknown"];
  const label = STATE_LABELS[state] ?? state.replace(/_/g, " ");
  return (
    <span style={{
      display: "inline-flex",
      alignItems: "center",
      padding: "5px 14px",
      borderRadius: "20px",
      fontSize: "0.8rem",
      fontWeight: 600,
      fontFamily: "Inter, sans-serif",
      background: cfg.bg,
      color: cfg.color,
      border: `1px solid ${cfg.border}`,
      boxShadow: cfg.shadow,
      transition: "all 0.3s ease",
      letterSpacing: "0.3px",
    }}>
      <span style={{
        width: "6px", height: "6px",
        borderRadius: "50%",
        background: cfg.color,
        marginRight: "8px",
        boxShadow: `0 0 6px ${cfg.color}`,
      }} />
      {label}
    </span>
  );
};
