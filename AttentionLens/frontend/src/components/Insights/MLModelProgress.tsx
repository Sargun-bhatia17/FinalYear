// src/components/Insights/MLModelProgress.tsx
// Shows ML model training status, trust weight bars, and retrain countdown.
// All calculations via insightsUtils — zero inline logic.
import React from "react";
import {
  calculateMLWeight,
  sessionsUntilRetrain,
} from "../../utils/insightsUtils";
import { INSIGHTS_CONSTANTS } from "../../constants/blueprint";
import "./Insights.css";

interface MLModelProgressProps {
  sessionCount: number;
  lastTrained: string | null;
}

function statusBadge(count: number): { label: string; className: string } {
  if (count < 50) return { label: "Cold Start", className: "ins-badge-cold" };
  if (count < 500) return { label: "Learning", className: "ins-badge-learning" };
  return { label: "Fully Trained", className: "ins-badge-trained" };
}

function formatLastTrained(ts: string | null): string {
  if (!ts) return "Never";
  try {
    const d = new Date(ts);
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return ts;
  }
}

export const MLModelProgress: React.FC<MLModelProgressProps> = ({
  sessionCount,
  lastTrained,
}) => {
  const badge = statusBadge(sessionCount);
  const mlWeight = calculateMLWeight(sessionCount);
  const ruleWeight = 1 - mlWeight;
  const retrainLeft = sessionsUntilRetrain(sessionCount);
  const progressPct = Math.min(
    (sessionCount / INSIGHTS_CONSTANTS.FIRST_RETRAIN_THRESHOLD) * 100,
    100
  );

  return (
    <div className="glass-card ins-ml-card">
      {/* Status badge */}
      <div className="ins-ml-status-row">
        <span className={`ins-ml-badge ${badge.className}`}>
          {badge.label}
        </span>
        <span className="ins-ml-session-count">
          {sessionCount} sessions
        </span>
      </div>

      {/* Progress bar — sessions toward first retrain */}
      <div className="ins-ml-section">
        <span className="ins-ml-label">Training Progress</span>
        <div className="ins-ml-bar-track">
          <div
            className="ins-ml-bar-fill ins-ml-bar-teal"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="ins-ml-hint">
          {retrainLeft > 0
            ? `${retrainLeft} sessions until next retrain`
            : "Retrain threshold reached"}
        </span>
      </div>

      {/* Trust weight bars */}
      <div className="ins-ml-section">
        <span className="ins-ml-label">Trust Weight Distribution</span>
        <div className="ins-ml-weight-row">
          <div className="ins-ml-weight-item">
            <span className="ins-ml-weight-label">Rule Engine</span>
            <div className="ins-ml-bar-track">
              <div
                className="ins-ml-bar-fill ins-ml-bar-purple"
                style={{ width: `${ruleWeight * 100}%` }}
              />
            </div>
            <span className="ins-ml-weight-pct">
              {(ruleWeight * 100).toFixed(0)}%
            </span>
          </div>
          <div className="ins-ml-weight-item">
            <span className="ins-ml-weight-label">ML Classifier</span>
            <div className="ins-ml-bar-track">
              <div
                className="ins-ml-bar-fill ins-ml-bar-cyan"
                style={{ width: `${mlWeight * 100}%` }}
              />
            </div>
            <span className="ins-ml-weight-pct">
              {(mlWeight * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      {/* Last trained */}
      <div className="ins-ml-section">
        <span className="ins-ml-label">Last Trained</span>
        <span className="ins-ml-value">{formatLastTrained(lastTrained)}</span>
      </div>

      {/* Explainer */}
      <p className="ins-ml-explainer">
        The ML weight grows as your data accumulates. Rules always maintain a 20% floor.
      </p>
    </div>
  );
};
