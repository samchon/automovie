import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseAddInclination } from "./prepareHumanTrunkPoseAddInclination";

test("adds the part's share of the spine inclination to the pitch, the roll and yaw kept", () => {
  const add = prepareHumanTrunkPoseAddInclination(0.25);
  assert.deepEqual(add([2, 3, 4], 40), [12, 3, 4]);
  assert.deepEqual(add(undefined, 40), [10, 0, 0]);
});
