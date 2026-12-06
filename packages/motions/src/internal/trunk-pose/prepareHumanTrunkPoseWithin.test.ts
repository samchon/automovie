import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseWithin } from "./prepareHumanTrunkPoseWithin";

test("clamps a value into the limits", () => {
  const within = prepareHumanTrunkPoseWithin({ min: -10, max: 20 });
  assert.deepEqual([within(-30, 0), within(5, 0), within(30, 0)], [-10, 5, 20]);
});

test("keeps the angle it was without limits", () => {
  assert.equal(prepareHumanTrunkPoseWithin(undefined)(30, 7), 7);
});
