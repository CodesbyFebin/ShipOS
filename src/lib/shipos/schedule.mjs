/**
 * When is a scheduled audit due?
 *
 * ScheduledAudit rows were stored and listed, but nothing ever executed them —
 * the worker's queues covered shipProject, auditJob, upgradeJob, optimizeJob and
 * demoJob only. This is the due calculation, kept pure so it can be tested.
 */

export const SCHEDULE_INTERVALS = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
};

/** Unknown frequencies fall back to daily rather than running every tick. */
export function intervalFor(frequency) {
  return SCHEDULE_INTERVALS[String(frequency ?? "").toLowerCase()] ?? SCHEDULE_INTERVALS.daily;
}

/** A schedule with no previous run is due immediately. */
export function isScheduleDue(frequency, lastRunAt, now = new Date()) {
  const interval = intervalFor(frequency);
  if (!lastRunAt) return true;
  const last = lastRunAt instanceof Date ? lastRunAt : new Date(lastRunAt);
  const at = last.getTime();
  if (!Number.isFinite(at)) return true;
  return now.getTime() - at >= interval;
}

/** Next run time, for display. */
export function nextRunAt(frequency, lastRunAt) {
  const interval = intervalFor(frequency);
  const last = lastRunAt ? new Date(lastRunAt) : null;
  return new Date((last && Number.isFinite(last.getTime()) ? last.getTime() : Date.now()) + interval);
}

/**
 * A stable id for one occurrence of a schedule. The audit job carries it under a
 * unique index, so a database — not a timing assumption — decides that one
 * occurrence can only ever produce one audit.
 */
export function occurrenceKeyFor(scheduleId, frequency, now = new Date()) {
  const interval = intervalFor(frequency);
  return `${scheduleId}:${Math.floor(now.getTime() / interval)}`;
}
