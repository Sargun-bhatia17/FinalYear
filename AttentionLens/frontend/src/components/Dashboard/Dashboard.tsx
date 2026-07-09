// src/components/Dashboard/Dashboard.tsx
// Main live-status panel. Delegates to RiskDial + StateTag.
// Shows active task connection when a task is set as active.
import React from "react";
import { Monitor, Activity } from "lucide-react";
import { RiskDial } from "../RiskDial/RiskDial";
import { StateTag } from "../StateTag/StateTag";
import type { DashboardProps } from "../../types";
import "./Dashboard.css";

export const Dashboard: React.FC<DashboardProps> = ({
  status,
  isLoading,
  activeTaskName,
  activeTaskStatus,
  isCountingDeepWork,
}) => {
  if (isLoading || !status) {
    return (
      <div className="glass-card dashboard-loading">
        <div className="loading-spinner" />
        <span className="loading-text">Loading live status…</span>
      </div>
    );
  }

  return (
    <div
      className="glass-card dashboard-card"
      data-task-status={activeTaskName ? activeTaskStatus : undefined}
    >
      <div className="dashboard-header">
        <Activity size={14} className="dashboard-header-icon" />
        <h2 className="dashboard-title">Live Status</h2>
        <span className="dashboard-quality-badge" data-quality={status.data_quality}>
          {status.data_quality}
        </span>
      </div>

      <div className="dashboard-body">
        <div className="dashboard-dial-area">
          <RiskDial score={status.risk_score} />
        </div>

        <div className="dashboard-info">
          <StateTag state={status.current_state} />

          <div className="dashboard-process">
            <Monitor size={15} style={{ color: "var(--accent-purple)", filter: "drop-shadow(0 0 4px var(--glow-purple))" }} />
            <span className="dashboard-process-name">{status.active_process}</span>
          </div>

          {/* Active task connection indicator */}
          {activeTaskName && (
            <p className={`dashboard-task-indicator ${isCountingDeepWork ? "counting" : "not-counting"}`}>
              {isCountingDeepWork
                ? `Counting toward: ${activeTaskName}`
                : "Not counting — switch to your task"
              }
            </p>
          )}

          <p className="dashboard-window-title" title={status.active_window_title}>
            {status.active_window_title}
          </p>

          {status.fired_protocol && (
            <span className="dashboard-protocol-tag">
              ⚡ {status.fired_protocol.replace(/_/g, " ")}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
