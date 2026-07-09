// src/components/OffTrackPopup/OffTrackPopup.tsx
// Centered modal popup when user goes off track or high risk.
import React from "react";
import { AlertTriangle } from "lucide-react";
import type { OffTrackPopupProps } from "../../types";
import "./OffTrackPopup.css";

export const OffTrackPopup: React.FC<OffTrackPopupProps> = ({
  visible,
  taskName,
  minutesLost,
  onDismiss,
}) => {
  if (!visible) return null;

  return (
    <div className="offtrack-overlay" onClick={onDismiss}>
      <div className="offtrack-modal glass-card" onClick={e => e.stopPropagation()}>
        <div className="offtrack-icon-wrap">
          <AlertTriangle size={28} />
        </div>
        <h3 className="offtrack-title">You may be off track</h3>
        <div className="offtrack-details">
          <p className="offtrack-task">
            Active Task: <span className="highlight">{taskName}</span>
          </p>
          <p className="offtrack-lost-time">
            Time lost: <span className="highlight-red">{minutesLost}m</span>
          </p>
        </div>
        <p className="offtrack-desc">
          Consider getting back to focused work to resume counting towards your task.
        </p>
        <button className="offtrack-dismiss-btn" onClick={onDismiss}>
          <span>Get Back on Track</span>
        </button>
      </div>
    </div>
  );
};
