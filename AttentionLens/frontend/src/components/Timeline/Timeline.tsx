// src/components/Timeline/Timeline.tsx
// Horizontal bar chart with color legend. Each block width = (duration_min / 1440) * 100.
// Tooltip on hover: primary_process + start/end times.
import React, { useState } from "react";
import { Clock } from "lucide-react";
import type { TimelineProps, SessionBlock } from "../../types";
import "./Timeline.css";

const STATE_COLORS: Record<string, string> = {
  Deep_Work:       "var(--color-deep-work)",
  Pondering:       "var(--color-pondering)",
  Passive_Leisure: "var(--color-leisure)",
  Active_Meeting:  "var(--color-meeting)",
  Idle_Away:       "var(--color-idle)",
  Unknown:         "var(--text-muted)",
};

const STATE_LABELS: Record<string, string> = {
  Deep_Work:       "Deep Work",
  Pondering:       "Pondering",
  Passive_Leisure: "Passive Leisure",
  Active_Meeting:  "Active Meeting",
  Idle_Away:       "Idle / Away",
  Unknown:         "Unknown",
};

function durationMin(s: SessionBlock): number {
  const ms = new Date(s.end_time).getTime() - new Date(s.start_time).getTime();
  return Math.max(1, ms / 60_000);
}

function fmt(iso: string): string {
  return iso.split(" ")[1]?.slice(0, 5) ?? iso;
}

export const Timeline: React.FC<TimelineProps> = ({ sessions }) => {
  const [hovered, setHovered] = useState<SessionBlock | null>(null);

  // Determine which states are actually present for the legend
  const presentStates = new Set(sessions.map(s => s.state));

  return (
    <div className="glass-card timeline-card">
      <div className="timeline-header">
        <Clock size={14} className="timeline-header-icon" />
        <h2 className="timeline-title">Today's Timeline</h2>
        <span className="timeline-count">{sessions.length} sessions</span>
      </div>

      {sessions.length === 0 ? (
        <div className="timeline-empty">
          <Clock size={28} style={{ color: "var(--text-muted)", opacity: 0.4 }} />
          <p>No sessions recorded today.</p>
        </div>
      ) : (
        <>
          {/* Bar chart */}
          <div className="timeline-bar-container">
            {sessions.map((s, i) => {
              const w = Math.max(0.3, (durationMin(s) / 1440) * 100);
              const isHov = hovered === s;
              return (
                <div key={i}
                  className={`timeline-segment ${isHov ? "active" : ""}`}
                  style={{
                    width: `${w}%`,
                    background: STATE_COLORS[s.state] ?? "#3a3a4a",
                    boxShadow: isHov ? `0 0 12px ${STATE_COLORS[s.state] ?? "#3a3a4a"}` : undefined,
                  }}
                  onMouseEnter={() => setHovered(s)}
                  onMouseLeave={() => setHovered(null)}
                />
              );
            })}
          </div>

          {/* Hover detail */}
          {hovered && (
            <div className="timeline-tooltip">
              <span className="tooltip-dot" style={{ background: STATE_COLORS[hovered.state] ?? "#3a3a4a" }} />
              <span className="tooltip-process">{hovered.primary_process}</span>
              <span className="tooltip-time">{fmt(hovered.start_time)} – {fmt(hovered.end_time)}</span>
              <span className="tooltip-state">{STATE_LABELS[hovered.state] ?? hovered.state.replace(/_/g, " ")}</span>
              <span className="tooltip-duration">{Math.round(durationMin(hovered))}m</span>
            </div>
          )}

          {/* Color legend */}
          <div className="timeline-legend">
            {Object.entries(STATE_COLORS)
              .filter(([state]) => presentStates.has(state))
              .map(([state, color]) => (
              <div key={state} className="legend-item">
                <span className="legend-swatch" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
                <span className="legend-label">{STATE_LABELS[state] ?? state}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
