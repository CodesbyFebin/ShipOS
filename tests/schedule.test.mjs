import assert from "node:assert/strict";
import test from "node:test";
import { intervalFor, isScheduleDue, nextRunAt, SCHEDULE_INTERVALS } from "../src/lib/shipos/schedule.mjs";

const now = new Date("2026-12-26T12:00:00Z");
const hoursAgo = (h) => new Date(now.getTime() - h * 3600_000);

test("a schedule that never ran is due immediately", () => {
  assert.equal(isScheduleDue("daily", null, now), true);
  assert.equal(isScheduleDue("daily", undefined, now), true);
});

test("daily runs again after 24 hours, not before", () => {
  assert.equal(isScheduleDue("daily", hoursAgo(23), now), false);
  assert.equal(isScheduleDue("daily", hoursAgo(24), now), true);
  assert.equal(isScheduleDue("daily", hoursAgo(48), now), true);
});

test("weekly waits a week", () => {
  assert.equal(isScheduleDue("weekly", hoursAgo(24 * 6), now), false);
  assert.equal(isScheduleDue("weekly", hoursAgo(24 * 7), now), true);
});

test("an unknown or empty frequency behaves as daily, never as every tick", () => {
  assert.equal(intervalFor("hourly"), SCHEDULE_INTERVALS.hourly);
  assert.equal(intervalFor(""), SCHEDULE_INTERVALS.daily);
  assert.equal(intervalFor("nonsense"), SCHEDULE_INTERVALS.daily);
  assert.equal(intervalFor(null), SCHEDULE_INTERVALS.daily);
  assert.equal(isScheduleDue("nonsense", hoursAgo(1), now), false);
});

test("an unparseable lastRunAt does not wedge the schedule", () => {
  assert.equal(isScheduleDue("daily", "not a date", now), true);
});

test("nextRunAt adds the interval", () => {
  assert.equal(nextRunAt("daily", now).toISOString(), "2026-12-27T12:00:00.000Z");
  assert.equal(nextRunAt("weekly", now).toISOString(), "2027-01-02T12:00:00.000Z");
});
