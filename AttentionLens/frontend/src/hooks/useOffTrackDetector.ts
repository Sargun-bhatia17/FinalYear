import { useState, useEffect, useRef, useCallback } from 'react';
import { BLUEPRINT_CONSTANTS } from '../constants/blueprint';

interface UseOffTrackDetectorReturn {
  shouldShowModal: boolean;
  minutesLost: number;
  dismissModal: () => void;
}

/**
 * Detects off-track conditions (sustained high risk or prolonged idle) and
 * triggers a modal warning. Uses refs for counters to avoid re-render churn.
 *
 * After dismiss, counters reset to zero — the modal cannot retrigger until
 * thresholds are reached again from scratch.
 */
export function useOffTrackDetector(
  riskScore: number,
  currentState: string,
  hasActiveTask: boolean,
): UseOffTrackDetectorReturn {
  const [shouldShowModal, setShouldShowModal] = useState<boolean>(false);
  const [minutesLost, setMinutesLost] = useState<number>(0);

  const consecutiveHighRiskPolls = useRef<number>(0);
  const idleStartTime = useRef<number | null>(null);
  const dismissed = useRef<boolean>(false);

  useEffect(() => {
    // ── Track consecutive high-risk polls ────────────────────────────────
    if (riskScore > BLUEPRINT_CONSTANTS.OFF_TRACK_RISK_SCORE) {
      consecutiveHighRiskPolls.current += 1;
    } else {
      consecutiveHighRiskPolls.current = 0;
    }

    // ── Track idle duration ─────────────────────────────────────────────
    const isIdle = currentState === 'Idle_Away' || currentState === 'Unknown';
    if (isIdle) {
      if (idleStartTime.current === null) {
        idleStartTime.current = Date.now();
      }
    } else {
      idleStartTime.current = null;
    }

    const currentIdleMinutes =
      idleStartTime.current !== null
        ? (Date.now() - idleStartTime.current) / 60_000
        : 0;

    // ── Check trigger conditions ────────────────────────────────────────
    if (!hasActiveTask || dismissed.current) return;

    const highRiskTriggered =
      consecutiveHighRiskPolls.current >=
      BLUEPRINT_CONSTANTS.OFF_TRACK_CONSECUTIVE_POLLS;

    const idleTriggered =
      currentIdleMinutes >= BLUEPRINT_CONSTANTS.AT_RISK_IDLE_MINUTES;

    if (highRiskTriggered || idleTriggered) {
      setMinutesLost(Math.round(currentIdleMinutes));
      setShouldShowModal(true);
      dismissed.current = true; // prevent retrigger until dismiss resets
    }
  }, [riskScore, currentState, hasActiveTask]);

  const dismissModal = useCallback(() => {
    setShouldShowModal(false);
    setMinutesLost(0);
    consecutiveHighRiskPolls.current = 0;
    idleStartTime.current = null;
    dismissed.current = false; // allow future triggers from zero
  }, []);

  return { shouldShowModal, minutesLost, dismissModal };
}
