// src/components/AlertBanner/AlertBanner.tsx
// Conditionally rendered when risk > 0.75 for 3+ consecutive minutes.
import React from "react";
import { AlertTriangle } from "lucide-react";
import type { AlertBannerProps } from "../../types";
import "./AlertBanner.css";

const THREE_MINUTES_MS = 3 * 60 * 1000;

export const AlertBanner: React.FC<AlertBannerProps> = ({ risk, alert, sinceMs }) => {
  const shouldShow = risk >= 0.75 && sinceMs >= THREE_MINUTES_MS;
  if (!shouldShow || !alert) return null;

  return (
    <div className="alert-banner glass-card">
      <div className="alert-icon-wrap">
        <AlertTriangle size={20} />
      </div>
      <div className="alert-body">
        <p className="alert-title">{alert.actionable_prompt}</p>
        <p className="alert-subtitle">{alert.suggested_action}</p>
      </div>
      <div className="alert-timer">
        {Math.floor(sinceMs / 60000)}m
      </div>
    </div>
  );
};
