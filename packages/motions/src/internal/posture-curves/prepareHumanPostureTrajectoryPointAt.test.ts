import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanPostureTrajectoryPointAt } from "./prepareHumanPostureTrajectoryPointAt";

test("reads the three coordinates from the offset on", () => {
  const coordinates: readonly number[] = [1, 2, 3, 4, 5, 6, 7];
  assert.deepEqual(prepareHumanPostureTrajectoryPointAt(coordinates, 0), { x: 1, y: 2, z: 3 });
  assert.deepEqual(prepareHumanPostureTrajectoryPointAt(coordinates, 3), { x: 4, y: 5, z: 6 });
  assert.deepEqual(prepareHumanPostureTrajectoryPointAt(coordinates, 4), { x: 5, y: 6, z: 7 });
});
