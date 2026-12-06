import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addWeightedTrunkSpineAngles } from "./addWeightedTrunkSpineAngles";

test("adds each axis of the turn, scaled by its weight, to the joint's angles", (): void => {
  assert.deepEqual(addWeightedTrunkSpineAngles([10, -4, 2], [20, 8, -6], 0.25), [15, -2, 0.5]);
});

test("starts an unwritten joint at rest and leaves it there under no weight", (): void => {
  assert.deepEqual(addWeightedTrunkSpineAngles(undefined, [20, 8, -6], 0.5), [10, 4, -3]);
  assert.deepEqual(addWeightedTrunkSpineAngles([1, 2, 3], [20, 8, -6], 0), [1, 2, 3]);
});
