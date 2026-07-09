// src/components/Blueprint/LeakedTimePanel.tsx
// Horizontal bar chart showing time leaked to non-productive apps.
// Zero logic — all data comes from props.
import React from "react";
import type { LeakedApp } from "../../types";
import "./Blueprint.css";

interface LeakedTimePanelProps {
  leakedApps: LeakedApp[];
  totalLeakedMinutes: number;
}

export const LeakedTimePanel: React.FC<LeakedTimePanelProps> = ({
  leakedApps,
  totalLeakedMinutes,
}) => {
  const sorted = [...leakedApps].sort((a, b) => b.minutes - a.minutes);

  return (
    <div className="glass-card bp-leaked-panel">
      <h3 className="bp-section-title">
        <span className="bp-section-icon">⏳</span>
        Leaked Time
      </h3>

      {sorted.length === 0 ? (
        <div className="bp-empty-state">
          <p>No time leaked yet — great focus!</p>
        </div>
      ) : (
        <div className="bp-leaked-list">
          {sorted.map((app) => {
            const widthPct =
              totalLeakedMinutes > 0
                ? (app.minutes / totalLeakedMinutes) * 100
                : 0;
            return (
              <div key={app.app} className="bp-leaked-item">
                <div className="bp-leaked-label">
                  <span className="bp-leaked-app-name">
                    {app.app.replace(".exe", "")}
                  </span>
                  <span className="bp-leaked-minutes">{app.minutes}m</span>
                </div>
                <div className="bp-leaked-bar-bg">
                  <div
                    className="bp-leaked-bar-fill"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
