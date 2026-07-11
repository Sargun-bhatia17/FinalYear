// src/components/Insights/RuleEngineLog.tsx
// Scrollable timeline of rule engine fire events. Zero calculations — all formatting
// comes from insightsUtils. Max height 400px with overflow scroll.
import React from "react";
import type { RuleLogEntry } from "../../types/index";
import { formatState, formatRiskLevel } from "../../utils/insightsUtils";
import "./Insights.css";

interface RuleEngineLogProps {
  entries: RuleLogEntry[];
  totalCount: number;
}

const STATE_COLORS: Record<string, string> = {
  Deep_Work: "var(--color-deep-work)",
  Pondering: "var(--color-pondering)",
  Idle_Away: "var(--accent-rose)",
  Passive_Leisure: "var(--accent-amber)",
};

function formatTimestamp(ts: string): string {
  try {
    const d = new Date(ts.replace(" ", "T"));
    const h = d.getHours();
    const m = d.getMinutes();
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${m.toString().padStart(2, "0")} ${ampm}`;
  } catch {
    return ts;
  }
}

export const RuleEngineLog: React.FC<RuleEngineLogProps> = ({
  entries,
  totalCount,
}) => {
  if (entries.length === 0) {
    return (
      <div className="glass-card ins-empty-state">
        <span className="ins-empty-icon">📋</span>
        <p>No sessions recorded yet</p>
      </div>
    );
  }

  return (
    <div className="glass-card ins-rule-log">
      <div className="ins-log-header">
        Showing last {entries.length} of {totalCount} events
      </div>
      <div className="ins-log-scroll">
        {entries.map((entry, i) => {
          const stateColor = STATE_COLORS[entry.state] ?? "var(--text-muted)";
          return (
            <div key={`${entry.timestamp}-${i}`} className="ins-log-entry">
              <span className="ins-log-time">
                {formatTimestamp(entry.timestamp)}
              </span>
              <span className="ins-log-process" title={entry.process}>
                {entry.process}
              </span>
              <span
                className="ins-log-state-badge"
                style={{
                  color: stateColor,
                  borderColor: stateColor,
                }}
              >
                {formatState(entry.state)}
              </span>
              <span
                className={`ins-log-risk-chip ins-risk-${formatRiskLevel(entry.risk_score).toLowerCase()}`}
              >
                {formatRiskLevel(entry.risk_score)}
              </span>
              <span className="ins-log-category">{entry.category}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
