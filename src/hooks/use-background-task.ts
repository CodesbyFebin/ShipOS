"use client";

import { useEffect } from "react";
import { scheduleBackgroundTask } from "./background-task.mjs";

type Task = (signal: AbortSignal) => void | Promise<void>;

/**
 * Cancel on unmount or dependency changes. Tasks must pass the signal to fetch
 * and check it before committing results.
 */
export function useBackgroundTask(task: Task, enabled = true, intervalMs?: number) {
  useEffect(() => {
    if (enabled) return scheduleBackgroundTask(task, intervalMs);
  }, [task, enabled, intervalMs]);
}
