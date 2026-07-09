// src/components/Blueprint/Blueprint.tsx
// Page container — calls all hooks, passes data as props. Zero calculations here.
import React from "react";
import { useLiveStatus } from "../../api/hooks";
import { useTodayBreakdown } from "../../hooks/useTodayBreakdown";
import { useBlueprintEngine } from "../../hooks/useBlueprintEngine";
import { useOffTrackDetector } from "../../hooks/useOffTrackDetector";
import { PlanInput } from "./PlanInput";
import { TaskCard } from "./TaskCard";
import { LeakedTimePanel } from "./LeakedTimePanel";
import { PaceOverview } from "./PaceOverview";
import { OffTrackModal } from "./OffTrackModal";
import { Zap, Target } from "lucide-react";
import "./Blueprint.css";

export const Blueprint: React.FC = () => {
  const { breakdown } = useTodayBreakdown();
  const { data: liveData } = useLiveStatus();

  const {
    tasks,
    addTask,
    removeTask,
    setActiveTask,
    markTaskDone,
    getPacePrediction,
  } = useBlueprintEngine(
    breakdown?.total_deep_work_minutes ?? 0,
    liveData?.current_state ?? "Unknown"
  );

  const activeTask = tasks.find((t) => t.isActive) ?? null;

  const { shouldShowModal, minutesLost, dismissModal } = useOffTrackDetector(
    liveData?.risk_score ?? 0,
    liveData?.current_state ?? "Unknown",
    activeTask !== null
  );

  const predictions = tasks.map(getPacePrediction);
  const currentState = liveData?.current_state ?? "Unknown";

  return (
    <main className="bp-container">
      {/* Off-track modal */}
      {shouldShowModal && (
        <OffTrackModal
          minutesLost={minutesLost}
          activeTaskName={activeTask?.name ?? ""}
          onDismiss={dismissModal}
        />
      )}

      {/* Page header */}
      <div className="bp-page-header">
        <h1 className="bp-page-title">
          <Target size={20} className="bp-page-title-icon" />
          Blueprint
        </h1>
        <p className="bp-page-subtitle">Plan your day, track your pace</p>
      </div>

      {/* Live status connection line */}
      {activeTask && (
        <div
          className={`bp-live-connection ${
            currentState === "Deep_Work" ? "counting" : "not-counting"
          }`}
        >
          {currentState === "Deep_Work"
            ? `Counting toward: ${activeTask.name}`
            : "Not counting — switch to your task"}
        </div>
      )}

      {/* Two-column layout */}
      <div className="bp-grid">
        {/* Left column (60%) */}
        <div className="bp-col-left">
          <PlanInput onAddTask={addTask} />

          {tasks.length === 0 && (
            <div className="glass-card bp-empty-hero">
              <Target size={32} style={{ opacity: 0.3 }} />
              <p>Add your first task to get started</p>
            </div>
          )}

          {tasks.map((task, i) => (
            <TaskCard
              key={task.id}
              task={task}
              prediction={predictions[i]}
              onSetActive={setActiveTask}
              onMarkDone={markTaskDone}
              onRemove={removeTask}
            />
          ))}

          <PaceOverview tasks={tasks} predictions={predictions} />
        </div>

        {/* Right column (40%) */}
        <div className="bp-col-right">
          <LeakedTimePanel
            leakedApps={breakdown?.leaked_time ?? []}
            totalLeakedMinutes={breakdown?.total_leisure_minutes ?? 0}
          />

          {/* Today summary numbers */}
          <div className="glass-card bp-today-summary">
            <h3 className="bp-section-title">
              <Zap
                size={14}
                style={{
                  color: "var(--accent-teal)",
                  filter: "drop-shadow(0 0 4px var(--glow-teal))",
                }}
              />
              Today's Numbers
            </h3>
            <div className="bp-summary-grid">
              <div className="bp-summary-item">
                <span className="bp-summary-label">Deep Work</span>
                <span className="bp-summary-value bp-accent">
                  {breakdown?.total_deep_work_minutes ?? 0}
                  <span className="bp-summary-unit">min</span>
                </span>
              </div>
              <div className="bp-summary-item">
                <span className="bp-summary-label">Idle</span>
                <span className="bp-summary-value">
                  {breakdown?.total_idle_minutes ?? 0}
                  <span className="bp-summary-unit">min</span>
                </span>
              </div>
              <div className="bp-summary-item">
                <span className="bp-summary-label">Leisure</span>
                <span className="bp-summary-value bp-warn">
                  {breakdown?.total_leisure_minutes ?? 0}
                  <span className="bp-summary-unit">min</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
