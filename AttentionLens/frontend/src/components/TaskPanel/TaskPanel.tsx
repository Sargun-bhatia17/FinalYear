// src/components/TaskPanel/TaskPanel.tsx
// Today's Tasks — frontend-only task tracking with progress bars and status badges.
// Zero logic — all state and actions come from hooks via props.
import React, { useState } from "react";
import { ListTodo, Plus, Check, Clock, Target, Trash2 } from "lucide-react";
import type { TaskPanelProps, TaskTrackingStatus } from "../../types";
import "./TaskPanel.css";

const STATUS_CONFIG: Record<TaskTrackingStatus, { label: string; className: string }> = {
  "on-track":      { label: "On Track",      className: "status-on-track" },
  "slowing-down":  { label: "Slowing Down",  className: "status-slowing" },
  "off-track":     { label: "Off Track",     className: "status-off-track" },
};

function formatDuration(minutes: number): string {
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${Math.round(minutes)}m`;
}

export const TaskPanel: React.FC<TaskPanelProps> = ({
  tasks,
  activeTaskId,
  taskStatuses,
  onAddTask,
  onRemoveTask,
  onToggleComplete,
  onSetActiveTask,
}) => {
  const [taskName, setTaskName] = useState("");
  const [taskHours, setTaskHours] = useState("");

  const handleAdd = () => {
    const name = taskName.trim();
    const hours = parseFloat(taskHours);
    if (!name || isNaN(hours) || hours <= 0) return;
    onAddTask(name, Math.round(hours * 60));
    setTaskName("");
    setTaskHours("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleAdd();
  };

  const activeTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);

  return (
    <div className="glass-card task-panel">
      <div className="task-header">
        <ListTodo size={14} className="task-header-icon" />
        <h2 className="task-title">Today's Tasks</h2>
        <span className="task-counter">{activeTasks.length} active</span>
      </div>

      {/* Input form */}
      <div className="task-input-row">
        <div className="task-input-group">
          <input
            type="text"
            className="task-name-input"
            placeholder="Task name…"
            value={taskName}
            onChange={e => setTaskName(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <div className="task-hours-wrapper">
            <input
              type="number"
              className="task-hours-input"
              placeholder="Hrs"
              min="0.25"
              step="0.25"
              value={taskHours}
              onChange={e => setTaskHours(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <span className="task-hours-suffix">h</span>
          </div>
        </div>
        <button className="task-add-btn" onClick={handleAdd} disabled={!taskName.trim() || !taskHours}>
          <Plus size={16} />
        </button>
      </div>

      {/* Task list */}
      <div className="task-list">
        {activeTasks.length === 0 && completedTasks.length === 0 && (
          <div className="task-empty">
            <Target size={24} style={{ opacity: 0.3 }} />
            <p>Add tasks to track your day</p>
          </div>
        )}

        {activeTasks.map(task => {
          const progressPct = Math.min(100, (task.earnedMinutes / task.targetMinutes) * 100);
          const status = taskStatuses[task.id] ?? "on-track";
          const statusCfg = STATUS_CONFIG[status];
          const isActive = task.id === activeTaskId;

          return (
            <div key={task.id} className={`task-item ${isActive ? "active-task" : ""}`}>
              <div className="task-item-top">
                {/* Active task radio */}
                <button
                  className={`task-active-radio ${isActive ? "selected" : ""}`}
                  onClick={() => onSetActiveTask(isActive ? null : task.id)}
                  title={isActive ? "Deactivate task" : "Set as active task"}
                >
                  {isActive && <span className="radio-dot" />}
                </button>

                <div className="task-item-info">
                  <div className="task-name-row">
                    <span className="task-item-name">{task.name}</span>
                    {/* Status badge */}
                    <span className={`task-status-badge ${statusCfg.className}`}>
                      {statusCfg.label}
                    </span>
                  </div>
                  <span className="task-item-meta">
                    <Clock size={10} />
                    {formatDuration(task.targetMinutes)} target
                  </span>
                </div>

                <div className="task-item-actions">
                  <button className="task-check-btn" onClick={() => onToggleComplete(task.id)} title="Mark complete">
                    <div className="task-check-circle" />
                  </button>
                  <button className="task-remove-btn" onClick={() => onRemoveTask(task.id)} title="Remove task">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              {/* Progress bar */}
              <div className="task-progress-row">
                <div className="task-progress-bar-bg">
                  <div
                    className="task-progress-bar-fill"
                    style={{ width: `${progressPct}%` }}
                    data-complete={progressPct >= 100 ? "true" : "false"}
                  />
                </div>
                <span className="task-progress-label">
                  {Math.round(task.earnedMinutes)}m / {task.targetMinutes}m
                </span>
              </div>
            </div>
          );
        })}

        {/* Completed tasks */}
        {completedTasks.length > 0 && (
          <>
            <div className="task-completed-divider">
              <span>Completed ({completedTasks.length})</span>
            </div>
            {completedTasks.map(task => (
              <div key={task.id} className="task-item completed">
                <div className="task-item-top">
                  <button className="task-check-btn done" onClick={() => onToggleComplete(task.id)}>
                    <Check size={12} />
                  </button>
                  <div className="task-item-info">
                    <span className="task-item-name">{task.name}</span>
                    <span className="task-item-meta">
                      {Math.round(task.earnedMinutes)}m earned
                    </span>
                  </div>
                  <button className="task-remove-btn always-visible" onClick={() => onRemoveTask(task.id)} title="Remove task">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};
