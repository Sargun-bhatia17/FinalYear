// src/App.tsx
// Root component. Renders Navbar + routed pages. No business logic here.
import { useRef } from "react";
import { Routes, Route } from "react-router-dom";
import { Zap, Settings as SettingsIcon, BrainCircuit } from "lucide-react";
import { useLiveStatus, useDailySummary, useHealth } from "./api/hooks";
import { Dashboard } from "./components/Dashboard/Dashboard";
import { AlertBanner } from "./components/AlertBanner/AlertBanner";
import { ModelStatus } from "./components/ModelStatus/ModelStatus";
import { TaskPanel } from "./components/TaskPanel/TaskPanel";
import { OffTrackPopup } from "./components/OffTrackPopup/OffTrackPopup";
import { Navbar } from "./components/Navbar/Navbar";
import { Blueprint } from "./components/Blueprint/Blueprint";
import { Insights } from "./components/Insights/Insights";
import { useTasks } from "./hooks/useTasks";
import { useTaskTracker } from "./hooks/useTaskTracker";
import { HIGH_RISK_THRESHOLD } from "./constants";
import "./index.css";
import "./App.css";

// ── Home page (Dashboard) ──────────────────────────────────────────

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
            borderTopColor: "var(--accent-pink)",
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

      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px 24px", position: "relative" }}>
        
        {/* Decorative background glow */}
        <div style={{
          position: "absolute", top: "-100px", left: "20%", width: "400px", height: "400px",
          background: "radial-gradient(circle, var(--glow-pink) 0%, transparent 70%)",
          filter: "blur(60px)", zIndex: 0, opacity: 0.5, pointerEvents: "none"
        }} />

        <div style={{ position: "relative", zIndex: 1 }}>
          <AlertBanner risk={risk}
            alert={status ? { actionable_prompt: "High attention risk detected.",
              suggested_action: "Consider a short break or switching tasks." } : null}
            sinceMs={sinceMs} />

          {/* Two-column layout */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 360px",
            gap: "24px",
            alignItems: "start",
          }}>
            {/* Left column */}
            <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              <Dashboard
                status={status}
                isLoading={isLoading}
                activeTaskName={activeTask?.name}
                activeTaskStatus={activeTask ? taskStatuses[activeTask.id] : undefined}
                isCountingDeepWork={!!activeTask && status?.current_state === "Deep_Work"}
              />

              {/* Stats row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
                <ModelStatus health={health} summary={summary} />

                {/* Today's Summary card */}
                <div className="glass-card" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <h2 style={{
                    fontSize: "0.85rem", fontWeight: 600, color: "var(--text-secondary)",
                    textTransform: "uppercase", letterSpacing: "1px", marginBottom: "1.25rem",
                  }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <Zap size={16} style={{ color: "var(--accent-pink)", filter: "drop-shadow(0 0 6px var(--glow-pink))" }} />
                      Today's Summary
                    </span>
                  </h2>
                  <div style={{ display: "flex", justifyContent: "space-around", alignItems: "center" }}>
                    {[
                      { label: "Deep Work", value: `${summary?.deep_work_minutes ?? 0}`, unit: "m", color: "var(--color-deep-work)" },
                      { label: "Idle / Distracted", value: `${summary?.idle_minutes ?? 0}`, unit: "m", color: "var(--color-idle)" },
                    ].map(({ label, value, unit, color }) => (
                      <div key={label} style={{ textAlign: "center" }}>
                        <p style={{
                          fontSize: "2.5rem", fontWeight: 700,
                          color, lineHeight: 1, marginBottom: "8px"
                        }}>
                          {value}
                          <span style={{ fontSize: "1rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "2px" }}>{unit}</span>
                        </p>
                        <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: 500 }}>{label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right column — Task Panel */}
            <div style={{ position: "sticky", top: "100px" }}>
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
        </div>
      </main>
    </>
  );
}

// ── Settings page ──────────────────────────────────────────

function SettingsPage() {
  const { data: health } = useHealth();
  return (
    <main style={{ maxWidth: "800px", margin: "40px auto", padding: "0 24px" }}>
      <div className="glass-card" style={{ padding: "2rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "10px", marginBottom: "1.5rem" }}>
          <SettingsIcon size={24} style={{ color: "var(--accent-pink)" }} />
          Settings
        </h1>
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ borderBottom: "1px solid var(--border-subtle)", paddingBottom: "15px" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "8px" }}>System Status</h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
              Engine Connection: <span style={{ color: health?.status === "ok" ? "var(--color-deep-work)" : "var(--color-idle)", fontWeight: 600 }}>
                {health?.status === "ok" ? "Connected" : "Disconnected"}
              </span>
            </p>
          </div>
          <div>
            <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
              <BrainCircuit size={16} style={{ color: "var(--accent-pink)" }} />
              ML Predictor Mode
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "12px" }}>
              The engine automatically trains on your local window activity patterns to predict focus risk scores.
            </p>
            <div style={{ background: "var(--bg-surface)", padding: "12px 16px", borderRadius: "10px", fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Current training threshold: 50 sessions required for background training.
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

// ── Root App shell ──────────────────────────────────────────────────────────

export default function App() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)", color: "var(--text-primary)" }}>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/statement" element={<Blueprint />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>

      <footer style={{
        maxWidth: "1200px", margin: "40px auto 0 auto",
        padding: "20px 24px", textAlign: "center",
        fontSize: "0.72rem", color: "var(--text-muted)",
        borderTop: "1px solid var(--border-subtle)",
      }}>
        AttentionLens v1.0.0 · Local SQLite &amp; Random Forest
      </footer>
    </div>
  );
}
