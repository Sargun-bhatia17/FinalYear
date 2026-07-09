// src/components/Blueprint/TaskCard.tsx
// Individual task card with progress bar, status badge, pace line, and actions.
// Zero logic — all data comes from props.
import React from "react";
import type { PlannedTask, PacePrediction } from "../../types";
import "./Blueprint.css";

interface TaskCardProps {
  task: PlannedTask;
  prediction: PacePrediction;
  onSetActive: (id: string) => void;
  onMarkDone: (id: string) => void;
  onRemove: (id: string) => void;
}

const STATUS_COLORS: Record<PlannedTask["status"], string> = {
  "on-track":    "#10b981",
  "behind":      "#f59e0b",
  "at-risk":     "#ef4444",
  "done":        "#6b7280",
  "not-started": "#6b7280",
};

const STATUS_LABELS: Record<PlannedTask["status"], string> = {
  "on-track":    "On Track",
  "behind":      "Behind",
  "at-risk":     "At Risk",
  "done":        "Done",
  "not-started": "Not Started",
};

function formatTime(date: Date | null): string {
  if (!date) return "—";
  const h = date.getHours();
  const m = date.getMinutes();
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  const mm = m.toString().padStart(2, "0");
  return `${h12}:${mm} ${ampm}`;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  prediction,
  onSetActive,
  onMarkDone,
  onRemove,
}) => {
  const progressPct = Math.min(
    (task.completedMinutes / task.targetMinutes) * 100,
    100
  );
  const isDone = task.status === "done";
  const statusColor = STATUS_COLORS[task.status];

  const paceText = isDone
    ? "Completed"
    : prediction.isRealistic
      ? `Est. finish: ${formatTime(prediction.estimatedFinishTime)}`
      : "Won't finish today";

  return (
    <div
      className={`bp-task-card glass-card ${isDone ? "bp-task-done" : ""}`}
      style={{
        borderLeft: task.isActive
          ? "3px solid #10b981"
          : "3px solid transparent",
      }}
    >
      <div className="bp-task-top">
        <span
          className={`bp-task-name ${isDone ? "bp-strikethrough" : ""}`}
        >
          {task.name}
        </span>
        <span
          className="bp-status-badge"
          style={{
            background: `${statusColor}18`,
            color: statusColor,
            borderColor: `${statusColor}33`,
          }}
        >
          {STATUS_LABELS[task.status]}
        </span>
      </div>

      {/* Progress bar */}
      <div className="bp-progress-row">
        <div className="bp-progress-bar-bg">
          <div
            className="bp-progress-bar-fill"
            style={{
              width: `${progressPct}%`,
              background: isDone
                ? "#6b7280"
                : `linear-gradient(90deg, ${statusColor}, ${statusColor}cc)`,
            }}
          />
        </div>
        <span className="bp-progress-label">
          {Math.round(task.completedMinutes)}m / {task.targetMinutes}m
        </span>
      </div>

      {/* Pace line */}
      <p className="bp-pace-line">{paceText}</p>

      {/* Actions */}
      <div className="bp-task-actions">
        <button
          className="bp-action-btn bp-action-active"
          onClick={() => onSetActive(task.id)}
          disabled={isDone}
        >
          {task.isActive ? "Active" : "Set Active"}
        </button>
        <button
          className="bp-action-btn bp-action-done"
          onClick={() => onMarkDone(task.id)}
          disabled={isDone}
        >
          Done
        </button>
        <button
          className="bp-action-btn bp-action-remove"
          onClick={() => onRemove(task.id)}
        >
          Remove
        </button>
      </div>
    </div>
  );
};
