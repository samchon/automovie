import assert from "node:assert/strict";
import { test } from "vitest";

import { advanceMotionClock } from "./advanceMotionClock";

test("an example runs on, rests on its last pose and begins again", (): void => {
  // Two seconds long with a rest of 0.8 seconds, so one round takes 2.8.
  assert.equal(advanceMotionClock(1, 0.5, 2), 1.5);
  assert.equal(advanceMotionClock(1.5, 1, 2), 2.5);
  assert.ok(Math.abs(advanceMotionClock(2.5, 0.5, 2) - 0.2) < 1e-12);
});

test("a view that was out of the window for many rounds is inside one again", (): void => {
  assert.ok(Math.abs(advanceMotionClock(0, 28.5, 2) - 0.5) < 1e-12);
});
