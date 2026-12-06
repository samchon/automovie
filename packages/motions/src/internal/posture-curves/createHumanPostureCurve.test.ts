import type { IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createHumanPostureCurve } from "./createHumanPostureCurve";

function posture(): IAutoMovieMotionHumanPosture {
  return { root: { x: 0, y: 0.95, z: 0 }, yaw: 15, pitch: 0, roll: 0, joints: { spine: [5, 0, 0] }, limbs: {} };
}

test("holds the posture as it was given at every second", () => {
  const read: IAutoMovieMotionHumanActionPlan.Read = createHumanPostureCurve(posture());
  assert.deepEqual(read(0), posture());
  assert.deepEqual(read(3.5), posture());
});

test("is untouched by a later change to the given posture or to a read", () => {
  const given: IAutoMovieMotionHumanPosture = posture();
  const read: IAutoMovieMotionHumanActionPlan.Read = createHumanPostureCurve(given);
  given.yaw = 90;
  read(0).root.y = 0;
  assert.deepEqual(read(1), posture());
  assert.notEqual(read(1), read(1));
});
