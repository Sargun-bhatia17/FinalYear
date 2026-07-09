// src/components/Blueprint/PaceOverview.tsx
// Summary table of all tasks with predicted finish times and realistic indicators.
// Zero logic — all data comes from props.
import React from "react";
import type { PlannedTask, PacePrediction } from "../../types";
import "./Blueprint.css";

interface PaceOverviewProps {
  tasks: PlannedTask[];
  predictions: PacePrediction[];
}

function formatTime(date: Date | null): string {
  if (!date) return "—";
  const h = date.getHours();
  const m = date.getMinutes();
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  const mm = m.toString().padStart(2, "0");
  return `${h12}:${mm} ${ampm}`;
}

function formatAsHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function realisticIcon(task: PlannedTask, prediction: PacePrediction): string {
  if (task.status === "done") return "✅";
  if (prediction.isRealistic) return "✅";
  if (prediction.minutesRemaining <= 0) return "✅";
  // Estimated finish is past end of day but task still possible within midnight
  return prediction.estimatedFinishTime &&
    prediction.estimatedFinishTime.getDate() === new Date().getDate()
    ? "⚠️"
    : "❌";
}

export const PaceOverview: React.FC<PaceOverviewProps> = ({
  tasks,
  predictions,
}) => {
  const totalPlanned = tasks.reduce((s, t) => s + t.targetMinutes, 0);
  const totalCompleted = tasks.reduce((s, t) => s + t.completedMinutes, 0);

  return (
    <div className="glass-card bp-pace-overview">
      <h3 className="bp-section-title">
        <span className="bp-section-icon">🏁</span>
        Pace Overview
      </h3>

      {tasks.length === 0 ? (
        <div className="bp-empty-state">
          <p>Add tasks above to see pace predictions</p>
        </div>
      ) : (
        <>
          <div className="bp-pace-table">
            {tasks.map((task, i) => {
              const pred = predictions[i];
              const icon = realisticIcon(task, pred);
              return (
                <div key={task.id} className="bp-pace-row">
                  <span className="bp-pace-name">{task.name}</span>
                  <span className="bp-pace-time">
                    {task.status === "done"
                      ? "Done"
                      : formatTime(pred.estimatedFinishTime)}
                  </span>
                  <span className="bp-pace-icon">{icon}</span>
                </div>
              );
            })}
          </div>

          <div className="bp-pace-summary">
            <div className="bp-pace-stat">
              <span className="bp-pace-stat-label">Planned</span>
              <span className="bp-pace-stat-value">
                {formatAsHours(totalPlanned)}
              </span>
            </div>
            <div className="bp-pace-stat">
              <span className="bp-pace-stat-label">Completed</span>
              <span className="bp-pace-stat-value bp-accent">
                {formatAsHours(totalCompleted)}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
