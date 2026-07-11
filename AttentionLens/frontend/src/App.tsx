// src/App.tsx
// Root component. Renders Navbar + routed pages. No business logic here.
import { useRef } from "react";
import { Routes, Route } from "react-router-dom";
import { Zap } from "lucide-react";
import { useLiveStatus, useDailySummary, useHealth } from "./api/hooks";
import { Dashboard } from "./components/Dashboard/Dashboard";
import { Timeline } from "./components/Timeline/Timeline";
import { AlertBanner } from "./components/AlertBanner/AlertBanner";
import { ModelStatus } from "./components/ModelStatus/ModelStatus";
import { TaskPanel } from "./components/TaskPanel/TaskPanel";
import { OffTrackPopup } from "./components/OffTrackPopup/OffTrackPopup";
import { Navbar } from "./components/Navbar/Navbar";
import { Analytics } from "./pages/Analytics";
import { Blueprint } from "./components/Blueprint/Blueprint";
import { Insights } from "./components/Insights/Insights";
import { useTasks } from "./hooks/useTasks";
import { useTaskTracker } from "./hooks/useTaskTracker";
import { HIGH_RISK_THRESHOLD } from "./constants";
import "./index.css";
import "./App.css";

// ── Home page (existing dashboard) ──────────────────────────────────────────

function Home() {
  const { data: status, isLoading, isError } = useLiveStatus();
  const { data: summary }  = useDailySummary();
  const { data: health }   = useHealth();

  // ── Task state and operations (custom hook) ──────────────────────────
  const {
    tasks,
    activeTask,
    addTask,
    removeTask,
    toggleComplete,
    setActiveTask,
    incrementEarnedMinutes,
  } = useTasks();

  // ── Task tracking and off-track popup (custom hook) ──────────────────
  const {
    taskStatuses,
    offTrackModal,
    dismissOffTrack,
  } = useTaskTracker({
    status,
    tasks,
    activeTask,
    incrementEarnedMinutes,
  });

  // ── Track when risk first went above 0.75 (AlertBanner) ───────────────
  const highRiskSince = useRef<number | null>(null);
  const risk = status?.risk_score ?? 0;
  if (risk >= HIGH_RISK_THRESHOLD && !highRiskSince.current) {
    highRiskSince.current = Date.now();
  }
  if (risk < HIGH_RISK_THRESHOLD) {
    highRiskSince.current = null;
  }
  const sinceMs = highRiskSince.current ? Date.now() - highRiskSince.current : 0;

  if (isError) {
    return (
      <div style={{
        minHeight: "60vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}>
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
          <div style={{
            width: "40px", height: "40px",
            border: "2px solid var(--border-default)",
            borderTopColor: "var(--accent-teal)",
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite",
          }} />
          <p style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-secondary)" }}>Engine Starting…</p>
          <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Waiting for AttentionLens sidecar</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Off-track popup */}
      <OffTrackPopup
        visible={offTrackModal.visible}
        taskName={offTrackModal.taskName}
        minutesLost={offTrackModal.minutesLost}
        onDismiss={dismissOffTrack}
      />

      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px 24px" }}>
        <AlertBanner risk={risk}
          alert={status ? { actionable_prompt: "High attention risk detected.",
            suggested_action: "Consider a short break or switching tasks." } : null}
          sinceMs={sinceMs} />

        {/* Two-column layout */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 340px",
          gap: "16px",
          alignItems: "start",
        }}>
          {/* Left column */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <Dashboard
              status={status}
              isLoading={isLoading}
              activeTaskName={activeTask?.name}
              activeTaskStatus={activeTask ? taskStatuses[activeTask.id] : undefined}
              isCountingDeepWork={!!activeTask && status?.current_state === "Deep_Work"}
            />
            <Timeline sessions={summary?.sessions ?? []} />

            {/* Stats row */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <ModelStatus health={health} summary={summary} />

              {/* Today's Summary card */}
              <div className="glass-card" style={{ padding: "1.5rem", animation: "slideUp 0.4s ease 0.25s both" }}>
                <h2 style={{
                  fontSize: "0.7rem", fontWeight: 600, color: "var(--text-muted)",
                  textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "1.25rem",
                  fontFamily: "Outfit, sans-serif",
                }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                    <Zap size={14} style={{ color: "var(--accent-teal)", filter: "drop-shadow(0 0 4px var(--glow-teal))" }} />
                    Today
                  </span>
                </h2>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  {[
                    { label: "Deep Work", value: `${summary?.deep_work_minutes ?? 0}`, unit: "min", color: "var(--accent-teal)", glow: "var(--glow-teal)" },
                    { label: "Idle", value: `${summary?.idle_minutes ?? 0}`, unit: "min", color: "var(--text-muted)", glow: "none" },
                  ].map(({ label, value, unit, color, glow }) => (
                    <div key={label}>
                      <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "6px" }}>{label}</p>
                      <p style={{
                        fontSize: "1.8rem", fontWeight: 700,
                        fontFamily: "Outfit, sans-serif",
                        color, textShadow: glow !== "none" ? `0 0 20px ${glow}` : undefined,
                        lineHeight: 1,
                      }}>
                        {value}
                        <span style={{ fontSize: "0.65rem", fontWeight: 400, color: "var(--text-muted)", marginLeft: "4px" }}>{unit}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right column — Task Panel */}
          <div style={{ position: "sticky", top: "68px" }}>
            <TaskPanel
              tasks={tasks}
              activeTaskId={activeTask?.id ?? null}
              taskStatuses={taskStatuses}
              onAddTask={addTask}
              onRemoveTask={removeTask}
              onToggleComplete={toggleComplete}
              onSetActiveTask={setActiveTask}
            />
          </div>
        </div>
      </main>
    </>
  );
}

// ── Root App shell ──────────────────────────────────────────────────────────

export default function App() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)", color: "var(--text-primary)" }}>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/blueprint" element={<Blueprint />} />
        <Route path="/insights" element={<Insights />} />
      </Routes>

      <footer style={{
        maxWidth: "1200px", margin: "0 auto",
        padding: "20px 24px", textAlign: "center",
        fontSize: "0.72rem", color: "var(--text-muted)",
        borderTop: "1px solid var(--border-subtle)",
      }}>
        AttentionLens v1.0.0 · Local SQLite &amp; Random Forest
      </footer>
    </div>
  );
}
