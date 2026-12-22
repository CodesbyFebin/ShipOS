/**
 * Schedule external reads after mount. Polls await the previous read.
 * @param {(signal: AbortSignal) => void | Promise<void>} task
 * @param {number} [intervalMs]
 */
export function scheduleBackgroundTask(task, intervalMs) {
  const controller = new AbortController();
  const { signal } = controller;
  let timer;
  const run = async () => {
    if (signal.aborted) return;
    try {
      await task(signal);
    } catch {
      // Callers handle read failures; avoid unhandled rejections on teardown.
    } finally {
      if (!signal.aborted && intervalMs !== undefined) timer = setTimeout(run, intervalMs);
    }
  };
  // Defer until the mount is committed, including Strict Mode's setup/cleanup.
  timer = setTimeout(run, 0);
  return () => {
    controller.abort();
    clearTimeout(timer);
  };
}
