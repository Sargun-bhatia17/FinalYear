// src/hooks/useTasks.ts
// Pure task CRUD hook. All task state management lives here.
// No tracking logic — that's in useTaskTracker.

import { useState, useCallback, useMemo } from "react";
import type { Task, UseTasksReturn } from "../types";

export function useTasks(): UseTasksReturn {
  const [tasks, setTasks] = useState<Task[]>([]);

  const addTask = useCallback((name: string, targetMinutes: number) => {
    const newTask: Task = {
      id: crypto.randomUUID(),
      name,
      targetMinutes,
      earnedMinutes: 0,
      completed: false,
      isActive: false,
      addedAt: Date.now(),
    };
    setTasks(prev => [...prev, newTask]);
  }, []);

  const removeTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  }, []);

  const toggleComplete = useCallback((id: string) => {
    setTasks(prev => prev.map(t => {
      if (t.id !== id) return t;
      // When completing, also deactivate
      return { ...t, completed: !t.completed, isActive: false };
    }));
  }, []);

  const setActiveTask = useCallback((id: string | null) => {
    setTasks(prev => prev.map(t => ({
      ...t,
      isActive: t.id === id && !t.completed,
    })));
  }, []);

  const incrementEarnedMinutes = useCallback((id: string, seconds: number) => {
    const minutesToAdd = seconds / 60;
    setTasks(prev => prev.map(t => {
      if (t.id !== id) return t;
      return { ...t, earnedMinutes: t.earnedMinutes + minutesToAdd };
    }));
  }, []);

  const activeTask = useMemo(
    () => tasks.find(t => t.isActive && !t.completed) ?? null,
    [tasks]
  );

  return {
    tasks,
    activeTask,
    addTask,
    removeTask,
    toggleComplete,
    setActiveTask,
    incrementEarnedMinutes,
  };
}
