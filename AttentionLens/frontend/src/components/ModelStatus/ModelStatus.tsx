// src/components/ModelStatus/ModelStatus.tsx
// Polls /health every 30s. Displays training badge + session count.
import React from "react";
import { BrainCircuit } from "lucide-react";
import type { ModelStatusProps } from "../../types";
import "./ModelStatus.css";

function fmtDate(iso: string | null): string {
  if (!iso) return "Never";
  try { return new Date(iso).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" }); }
  catch { return iso; }
}

export const ModelStatus: React.FC<ModelStatusProps> = ({ health, summary }) => {
  const online   = health?.status === "ok";
  const trained  = summary?.model_last_trained ?? null;
  const sessions = summary?.model_session_count ?? 0;
  const N        = sessions;
  const w_ml     = Math.round(Math.min(0.8, N / 500) * 100);
  const w_rule   = 100 - w_ml;

  return (
    <div className="glass-card model-card">
      <div className="model-header">
        <BrainCircuit size={14} className="model-header-icon" />
        <h2 className="model-title">Model Status</h2>
        <span className={`model-status-badge ${online ? "online" : "offline"}`}>
          <span className="status-dot" />
          {online ? "Online" : "Offline"}
        </span>
      </div>

      <p className="model-trained-info">
        Trained {fmtDate(trained)} · <span className="model-sessions-count">{sessions}</span> sessions
      </p>

      <div className="model-weights">
        {[{ label: "Rule Engine", sublabel: "W_rule", pct: w_rule, colorVar: "--accent-blue" },
          { label: "ML Classifier", sublabel: "W_ml",  pct: w_ml,   colorVar: "--accent-teal" }].map(({ label, sublabel, pct, colorVar }) => (
          <div key={label} className="weight-row">
            <div className="weight-label-row">
              <span className="weight-label">{label} <span className="weight-sublabel">({sublabel})</span></span>
              <span className="weight-pct">{pct}%</span>
            </div>
            <div className="weight-bar-bg">
              <div className="weight-bar-fill" style={{
                width: `${pct}%`,
                background: `var(${colorVar})`,
                boxShadow: `0 0 10px color-mix(in srgb, var(${colorVar}) 40%, transparent)`,
              }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
