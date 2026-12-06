import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { athleticsClock } from "./athleticsClock";

const NEUTRAL: IAutoMovieMotionManner.IModifiers = {
  tempo: 1,
  hold: 1,
  extent: 1,
  curvature: 0,
  bend: 0,
  step: 1,
  swing: 1,
};

test("times the crouch and drive by tempo and the set by hold", () => {
  const clock: IAutoMovieMotionClock = athleticsClock(0.8, 0.6, {
    ...NEUTRAL,
    tempo: 0.8,
    hold: 1.5,
  });
  for (const [name, seconds] of [
    ["onYourMarks", 0],
    ["set", 1.2],
    ["gun", 2.4],
    ["rearBlockOff", 2.64],
    ["blockExit", 2.88],
  ] as const)
    assert.ok(Math.abs(clock.time(name) - seconds) < 1e-12, name);
});

test("leaves the block exits absent in a held set without a drive", () => {
  const clock: IAutoMovieMotionClock = athleticsClock(0.8, undefined, NEUTRAL);
  assert.equal(clock.time("set"), 1.5);
  assert.ok(Math.abs(clock.time("gun") - 2.3) < 1e-12);
  assert.ok(Math.abs(clock.end - 2.301) < 1e-12);
  const instants: readonly string[] = clock.instants.map(({ name }) => name);
  assert.ok(!instants.includes("rearBlockOff"));
  assert.ok(!instants.includes("blockExit"));
});
