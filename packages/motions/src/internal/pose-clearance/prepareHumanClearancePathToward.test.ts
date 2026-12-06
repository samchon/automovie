import type { IAutoMovieMotionHumanClearance } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanClearancePathToward } from "./prepareHumanClearancePathToward";

test("moves along the straight path from the first point by the share", () => {
  const toward: (u: number) => IAutoMovieMotionHumanClearance.IPoint = prepareHumanClearancePathToward(
    { z: 0, y: 1 },
    { z: 2, y: 0 },
  );
  assert.deepEqual(toward(0), { z: 0, y: 1 });
  assert.deepEqual(toward(0.5), { z: 1, y: 0.5 });
  assert.deepEqual(toward(1), { z: 2, y: 0 });
});
