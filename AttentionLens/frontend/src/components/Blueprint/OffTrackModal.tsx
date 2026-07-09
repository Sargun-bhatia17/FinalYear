// src/components/Blueprint/OffTrackModal.tsx
// Centered overlay modal for Blueprint off-track alerts.
// Renders nothing if parent doesn't mount it. No alert() or confirm().
import React from "react";
import { AlertTriangle } from "lucide-react";
import "./Blueprint.css";

interface OffTrackModalProps {
  minutesLost: number;
  activeTaskName: string;
  onDismiss: () => void;
}

export const OffTrackModal: React.FC<OffTrackModalProps> = ({
  minutesLost,
  activeTaskName,
  onDismiss,
}) => {
  return (
    <div className="bp-modal-overlay" onClick={onDismiss}>
      <div
        className="bp-modal glass-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bp-modal-icon-wrap">
          <AlertTriangle size={28} />
        </div>
        <h3 className="bp-modal-title">You're off track</h3>
        <div className="bp-modal-details">
          <p className="bp-modal-task">
            Active Task: <span className="bp-highlight">{activeTaskName}</span>
          </p>
          <p className="bp-modal-lost">
            <span className="bp-highlight-red">
              {minutesLost} minutes lost
            </span>
          </p>
        </div>
        <button className="bp-modal-dismiss-btn" onClick={onDismiss}>
          Get Back on Track
        </button>
      </div>
    </div>
  );
};
