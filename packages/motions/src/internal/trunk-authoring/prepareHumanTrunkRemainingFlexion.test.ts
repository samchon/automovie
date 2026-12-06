import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanRangeLimit } from "../reach-range/prepareHumanRangeLimit";
import { prepareHumanTrunkRemainingFlexion } from "./prepareHumanTrunkRemainingFlexion";

const posture: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: { spine: [10, 3, -2], neck: [5, 0, 0] },
  limbs: {},
};
const limit: number = prepareHumanRangeLimit("spine")("flexion")!;

test("bows a joint by the share of the flexion it has left, its other axes kept", (): void => {
  const bow = prepareHumanTrunkRemainingFlexion(["spine"])(posture);
  assert.deepEqual(bow(0.5).joints.spine, [10 + 0.5 * (limit - 10), 3, -2]);
  assert.deepEqual(bow(1).joints.spine, [limit, 3, -2]);
  assert.deepEqual(bow(0).joints.spine, [10, 3, -2]);
});

test("leaves the joints it was not given, and a joint already past its limit, where they are", (): void => {
  const bow = prepareHumanTrunkRemainingFlexion(["spine"])(posture);
  assert.deepEqual(bow(1).joints.neck, [5, 0, 0]);
  const past = prepareHumanTrunkRemainingFlexion(["spine"])({ ...posture, joints: { spine: [limit + 5, 0, 0] } });
  assert.deepEqual(past(1).joints.spine, [limit + 5, 0, 0]);
});

test("bows an unwritten joint from rest", (): void => {
  const bow = prepareHumanTrunkRemainingFlexion(["spine"])({ ...posture, joints: {} });
  assert.deepEqual(bow(0.25).joints.spine, [0.25 * limit, 0, 0]);
});
