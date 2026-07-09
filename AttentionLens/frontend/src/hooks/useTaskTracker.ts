// src/hooks/useTaskTracker.ts
// Reacts to live-status polls to track deep work accumulation,
// compute per-task on-track badges, and detect off-track conditions.
// All thresholds imported from constants.ts — no magic numbers.

import { useEffect, useRef, useState, useCallback } from "react";
import type { LiveStatus, Task, TaskTrackingStatus, OffTrackModalState, UseTaskTrackerReturn } from "../types";
import {
  POLL_INTERVAL_SEC,
  ON_TRACK_WINDOW_POLLS,
  SLOWING_DOWN_MAX_POLLS,
  OFF_TRACK_IDLE_POLLS,
  HIGH_RISK_THRESHOLD,
  HIGH_RISK_CONSECUTIVE_POLLS,
  DEEP_WORK_STATE,
  IDLE_STATES,
} from "../constants";

interface UseTaskTrackerArgs {
  status: LiveStatus | undefined;
  tasks: Task[];
  activeTask: Task | null;
  incrementEarnedMinutes: (id: string, seconds: number) => void;
}

export function useTaskTracker({
  status,
  tasks,
  activeTask,
  incrementEarnedMinutes,
}: UseTaskTrackerArgs): UseTaskTrackerReturn {

  // ── Per-task "polls since last deep work" counter ──────────────────────
  const pollsSinceDeepWork = useRef<Record<string, number>>({});

  // ── Off-track detection counters ───────────────────────────────────────
  const consecutiveIdlePolls = useRef(0);
  const consecutiveHighRiskPolls = useRef(0);
  const offTrackSinceRef = useRef<number | null>(null);
  const modalDismissedRef = useRef(false);

  // ── Derived state ──────────────────────────────────────────────────────
  const [taskStatuses, setTaskStatuses] = useState<Record<string, TaskTrackingStatus>>({});
  const [offTrackModal, setOffTrackModal] = useState<OffTrackModalState>({
    visible: false,
    taskName: "",
    minutesLost: 0,
  });

  // ── Main effect: runs on every live-status poll ────────────────────────
  useEffect(() => {
    if (!status) return;

    const currentState = status.current_state;
    const isDeepWork = currentState === DEEP_WORK_STATE;
    const isIdle = IDLE_STATES.includes(currentState);
    const hasActiveTask = activeTask !== null;

    // 1. Deep work accumulation
    if (isDeepWork && activeTask && !activeTask.completed) {
      incrementEarnedMinutes(activeTask.id, POLL_INTERVAL_SEC);
    }

    // 2. Update per-task polls-since-deep-work counters
    const counters = pollsSinceDeepWork.current;
    const newStatuses: Record<string, TaskTrackingStatus> = {};

    for (const task of tasks) {
      if (task.completed) continue;

      // Initialize counter if missing
      if (counters[task.id] === undefined) {
        counters[task.id] = 0;
      }

      // If this task is active and currently in deep work, reset its counter
      if (task.isActive && isDeepWork) {
        counters[task.id] = 0;
      } else {
        counters[task.id] += 1;
      }

      // Determine status badge
      const polls = counters[task.id];
      if (polls < ON_TRACK_WINDOW_POLLS) {
        newStatuses[task.id] = "on-track";
      } else if (polls < SLOWING_DOWN_MAX_POLLS) {
        newStatuses[task.id] = "slowing-down";
      } else {
        newStatuses[task.id] = "off-track";
      }
    }

    // Clean up counters for removed tasks
    for (const id of Object.keys(counters)) {
      if (!tasks.some(t => t.id === id)) {
        delete counters[id];
      }
    }

    setTaskStatuses(newStatuses);

    // 3. Off-track modal detection
    // Condition A: consecutive idle polls
    if (isIdle && hasActiveTask) {
      consecutiveIdlePolls.current += 1;
    } else {
      consecutiveIdlePolls.current = 0;
    }

    // Condition B: consecutive high-risk polls
    if (status.risk_score > HIGH_RISK_THRESHOLD) {
      consecutiveHighRiskPolls.current += 1;
    } else {
      consecutiveHighRiskPolls.current = 0;
    }

    const idleTriggered = consecutiveIdlePolls.current >= OFF_TRACK_IDLE_POLLS && hasActiveTask;
    const riskTriggered = consecutiveHighRiskPolls.current >= HIGH_RISK_CONSECUTIVE_POLLS && hasActiveTask;
    const shouldTriggerModal = (idleTriggered || riskTriggered) && !modalDismissedRef.current;

    if (shouldTriggerModal && !offTrackModal.visible) {
      // Snapshot the moment we go off-track
      if (!offTrackSinceRef.current) {
        offTrackSinceRef.current = Date.now();
      }
      setOffTrackModal({
        visible: true,
        taskName: activeTask?.name ?? "",
        minutesLost: Math.round((Date.now() - offTrackSinceRef.current) / 60_000),
      });
    }

    // Update minutesLost while modal is visible
    if (offTrackModal.visible && offTrackSinceRef.current) {
      setOffTrackModal(prev => ({
        ...prev,
        minutesLost: Math.round((Date.now() - offTrackSinceRef.current!) / 60_000),
      }));
    }

    // Reset dismiss flag when user gets back on track
    if (!isIdle && status.risk_score <= HIGH_RISK_THRESHOLD) {
      modalDismissedRef.current = false;
    }

  }, [status, tasks, activeTask, incrementEarnedMinutes]);

  const dismissOffTrack = useCallback(() => {
    setOffTrackModal({ visible: false, taskName: "", minutesLost: 0 });
    consecutiveIdlePolls.current = 0;
    consecutiveHighRiskPolls.current = 0;
    offTrackSinceRef.current = null;
    modalDismissedRef.current = true;
  }, []);

  return {
    taskStatuses,
    offTrackModal,
    dismissOffTrack,
  };
}
