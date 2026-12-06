import type { IAutoMovieMotionClock } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionClock } from "./motionClock";
import { motionClockStretch } from "./motionClockStretch";

test("integrates the factor of each span while preserving coincident instants", () => {
  const input: IAutoMovieMotionClock = motionClock(6, [
    { name: "ready", time: 1 },
    { name: "touch", time: 1 },
    { name: "release", time: 3 },
  ]);

  const timed: IAutoMovieMotionClock = motionClockStretch(input, [2, 5, 0.5, 0.25]);

  assert.deepEqual(timed.instants, [
    { name: "ready", time: 2 },
    { name: "touch", time: 2 },
    { name: "release", time: 3 },
  ]);
  assert.equal(timed.end, 3.75);
  assert.equal(input.time("ready"), 1);
  assert.equal(input.end, 6);
});

test("identifies the first span whose factor is invalid even if that span is empty", () => {
  const input: IAutoMovieMotionClock = motionClock(6, [
    { name: "ready", time: 1 },
    { name: "touch", time: 1 },
  ]);

  assert.throws(
    () => motionClockStretch(input, [2, 0, -1]),
    { message: 'The span "ready" opens is stretched by a positive factor' },
  );
});
