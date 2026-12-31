import assert from "node:assert/strict";
import { test } from "vitest";

import { openPhotoDetector } from "./openPhotoDetector";
import { runPhotoTask } from "./runPhotoTask";

test("idle graphs close immediately even if a different subject is still running", async () => {
  let stops = 0;
  const result = await openPhotoDetector(async () => ({
    success: true, value: {
      async detect() { throw new Error("unexpected"); },
      close() { ++stops; },
    },
  }));
  assert.ok(result.success);
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => { release = resolve; });
  const other = runPhotoTask(() => blocked, new AbortController().signal);
  await Promise.resolve();
  result.value.close();
  result.value.close();
  release();
  await other;
  assert.equal(stops, 1);
});

test("a cancelled inference does not start its queued replacement until disposal", async () => {
  const events: string[] = [];
  const controller = new AbortController();
  const running = runPhotoTask(async () => {
    events.push("start");
    controller.abort();
    await Promise.resolve();
    events.push("finish");
  }, controller.signal);
  const next = runPhotoTask(async () => { events.push("next"); }, new AbortController().signal);
  await assert.rejects(running, { name: "AbortError" });
  await next;
  assert.deepEqual(events, ["start", "finish", "next"]);
});

test("a failed startup cannot reveal a private filename and the next subject can start", async () => {
  const failed = await openPhotoDetector(async () => { throw new Error("private name"); });
  assert.ok(!failed.success && failed.reason === "detector");
  assert.doesNotMatch(failed.message, /private/);
  const result = await openPhotoDetector(async () => ({ success: false, reason: "backend", message: "no" }));
  assert.ok(!result.success && result.reason === "backend");
});
