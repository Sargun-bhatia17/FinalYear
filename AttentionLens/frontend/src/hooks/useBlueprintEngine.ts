import { useState, useEffect, useRef, useCallback } from 'react';
import type { PlannedTask, PacePrediction } from '../types/index';
import { BLUEPRINT_CONSTANTS } from '../constants/blueprint';

interface UseBlueprintEngineReturn {
  tasks: PlannedTask[];
  addTask: (name: string, targetMinutes: number) => void;
  removeTask: (id: string) => void;
  setActiveTask: (id: string) => void;
  markTaskDone: (id: string) => void;
  getPacePrediction: (task: PlannedTask) => PacePrediction;
}

/**
 * Core Blueprint engine — manages PlannedTask state, distributes deep work
 * minutes to the active task, and computes pace predictions.
 */
export function useBlueprintEngine(
  deepWorkMinutesFromApi: number,
  currentState: string,
): UseBlueprintEngineReturn {
  const [tasks, setTasks] = useState<PlannedTask[]>([]);
  const previousDeepWork = useRef<number>(deepWorkMinutesFromApi);

  // ── Deep work distribution ──────────────────────────────────────────────
  useEffect(() => {
    const delta = deepWorkMinutesFromApi - previousDeepWork.current;
    previousDeepWork.current = deepWorkMinutesFromApi;

    // Never subtract minutes
    if (delta <= 0) return;

    setTasks((prev) =>
      prev.map((task) => {
        if (!task.isActive) return task;
        return { ...task, completedMinutes: task.completedMinutes + delta };
      }),
    );
  }, [deepWorkMinutesFromApi]);

  // ── Status recalculation ────────────────────────────────────────────────
  useEffect(() => {
    setTasks((prev) =>
      prev.map((task) => {
        const newStatus = computeStatus(task, currentState);
        if (newStatus === task.status) return task;
        return { ...task, status: newStatus };
      }),
    );
  }, [deepWorkMinutesFromApi, currentState]);

  // ── Task CRUD ───────────────────────────────────────────────────────────

  const addTask = useCallback((name: string, targetMinutes: number) => {
    const newTask: PlannedTask = {
      id: crypto.randomUUID(),
      name,
      targetMinutes,
      createdAt: new Date().toISOString(),
      completedMinutes: 0,
      status: 'not-started',
      isActive: false,
    };
    setTasks((prev) => [...prev, newTask]);
  }, []);

  const removeTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setActiveTask = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) => ({
        ...t,
        isActive: t.id === id,
      })),
    );
  }, []);

  const markTaskDone = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: 'done' as const, isActive: false } : t,
      ),
    );
  }, []);

  // ── Pace prediction ─────────────────────────────────────────────────────

  const getPacePrediction = useCallback((task: PlannedTask): PacePrediction => {
    const elapsedMinutes =
      (Date.now() - new Date(task.createdAt).getTime()) / 60_000;
    const focusRate = task.completedMinutes / Math.max(elapsedMinutes, 1);
    const minutesRemaining = task.targetMinutes - task.completedMinutes;
    const minutesToFinish =
      minutesRemaining / Math.max(focusRate, BLUEPRINT_CONSTANTS.MINIMUM_FOCUS_RATE);
    const estimatedFinish = new Date(Date.now() + minutesToFinish * 60_000);
    const isRealistic =
      estimatedFinish.getHours() < BLUEPRINT_CONSTANTS.END_OF_DAY_HOUR;

    return {
      taskId: task.id,
      estimatedFinishTime: estimatedFinish,
      focusRateRequired: focusRate,
      isRealistic,
      minutesRemaining,
    };
  }, []);

  return {
    tasks,
    addTask,
    removeTask,
    setActiveTask,
    markTaskDone,
    getPacePrediction,
  };
}

// ── Internal helpers (not exported) ───────────────────────────────────────────

function computeStatus(
  task: PlannedTask,
  currentState: string,
): PlannedTask['status'] {
  // 'done' takes highest priority
  if (task.status === 'done') return 'done';
  if (task.completedMinutes >= task.targetMinutes) return 'done';

  // not-started
  if (task.completedMinutes === 0) return 'not-started';

  // at-risk: currently idle/leisure while this task is active
  if (
    task.isActive &&
    (currentState === 'Idle_Away' || currentState === 'Passive_Leisure')
  ) {
    return 'at-risk';
  }

  // Pace-based status
  const elapsedMinutes =
    (Date.now() - new Date(task.createdAt).getTime()) / 60_000;
  const focusRate = task.completedMinutes / Math.max(elapsedMinutes, 1);
  const minutesRemaining = task.targetMinutes - task.completedMinutes;
  const minutesToFinish =
    minutesRemaining / Math.max(focusRate, BLUEPRINT_CONSTANTS.MINIMUM_FOCUS_RATE);
  const estimatedFinish = new Date(Date.now() + minutesToFinish * 60_000);
  const isRealistic =
    estimatedFinish.getHours() < BLUEPRINT_CONSTANTS.END_OF_DAY_HOUR;

  if (isRealistic) return 'on-track';

  // Not realistic but still before midnight
  const midnight = new Date();
  midnight.setHours(23, 59, 59, 999);
  if (estimatedFinish <= midnight) return 'behind';

  return 'behind';
}
