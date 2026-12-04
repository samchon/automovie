import type { IAutoMovieMotionClock } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { stickBallClock } from "./stickBallClock";

test("offsets the stroke and its follow-through by the acquisition seconds", () => {
  const acquired: IAutoMovieMotionClock = stickBallClock(0.4, 1);
  const held: IAutoMovieMotionClock = stickBallClock(0, 1);
  for (const [name, expected] of [
    ["gripped", 0],
    ["stroke", 0.55],
    ["strokeEnd", 0.85],
    ["end", 1],
  ] as const) {
    assert.ok(Math.abs(held.time(name) - expected) < 1e-12, name);
    assert.ok(Math.abs(acquired.time(name) - expected - 0.4) < 1e-12, name);
  }
});
