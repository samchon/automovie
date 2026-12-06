import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseToward } from "./prepareHumanTrunkPoseToward";

test("moves the ratio's share of the way to the limit its signed direction names", () => {
  const toward = prepareHumanTrunkPoseToward({ min: -10, max: 30 }, 1);
  assert.equal(toward(10, 0.5), 20);
  assert.equal(toward(10, -0.5), 0);
  assert.equal(toward(10, 0), 10);
  // A negative sign swaps the ends.
  assert.equal(prepareHumanTrunkPoseToward({ min: -10, max: 30 }, -1)(10, 0.5), 0);
});

test("keeps the angle without limits", () => {
  assert.equal(prepareHumanTrunkPoseToward(undefined, 1)(10, 1), 10);
});
