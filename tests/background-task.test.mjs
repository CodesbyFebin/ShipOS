import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { scheduleBackgroundTask } from "../src/hooks/background-task.mjs";

test("background work cancelled before mount commit never starts", async () => {
  let calls = 0;
  const cancel = scheduleBackgroundTask(() => { calls++; });
  cancel();
  await delay(20);
  assert.equal(calls, 0);
});

test("polling waits for the current task and aborts on cleanup", async (t) => {
  let calls = 0;
  let active = 0;
  let maxActive = 0;
  let signal;
  let started;
  const firstStarted = new Promise(resolve => { started = resolve; });
  let release;
  const firstDone = new Promise(resolve => { release = resolve; });
  const cancel = scheduleBackgroundTask(async (currentSignal) => {
    signal = currentSignal;
    calls++;
    active++;
    maxActive = Math.max(active, maxActive);
    if (calls === 1) {
      started();
      await firstDone;
    }
    active--;
  }, 5);
  t.after(() => { cancel(); release(); });
  await firstStarted;
  await delay(20);
  assert.equal(calls, 1);
  assert.equal(maxActive, 1);
  cancel();
  assert.equal(signal.aborted, true);
  release();
  await delay(20);
  assert.equal(calls, 1);
});

test("one-shot external read runs once and is cancelled on cleanup", async () => {
  let calls = 0;
  let signal;
  let done;
  const completed = new Promise(resolve => { done = resolve; });
  const cancel = scheduleBackgroundTask(currentSignal => {
    signal = currentSignal;
    calls++;
    done();
  });
  await completed;
  await delay(20);
  assert.equal(calls, 1);
  cancel();
  assert.equal(signal.aborted, true);
});
